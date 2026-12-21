import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Bell,
  ChefHat,
  CloudOff,
  Flame,
  Printer,
  Radio,
  Sun,
  Timer,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TicketImpression } from "@/components/TicketImpression";
import { BadgeTypeCommande, BlocContactClient } from "@/components/InfoCommandeDistance";
import { ModalPinEmploye } from "@/components/ModalPinEmploye";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  estCommandeDistance,
  heureCourte,
  jouerBip,
  LIBELLE_STATUT,
  normaliserOptionsChoisies,
  vibrerAlerte,
  type Commande,
  type LigneCommande,
  type StatutCommande,
  libelleTable,
} from "@/lib/menu";
import { useEspace } from "@/lib/use-espace";
import { useWakeLock } from "@/lib/use-wake-lock";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/cuisine")({
  head: () => ({
    meta: [
      { title: "Écran Cuisine — Commandes en préparation | Dalbo QR" },
      {
        name: "description",
        content:
          "Écran cuisine plein format : nouvelles commandes, préparations en cours et plats prêts, avec chronomètre et alertes d'attente.",
      },
      { property: "og:title", content: "Écran Cuisine — Dalbo QR" },
      {
        property: "og:description",
        content:
          "Trois colonnes en temps réel pour piloter la préparation des commandes en cuisine.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EcranCuisine,
});

/** Seuils d'alerte du chronomètre, en minutes. */
const SEUIL_ORANGE = 10;
const SEUIL_ROUGE = 20;

type Colonne = {
  statut: Extract<StatutCommande, "nouvelle" | "en_preparation" | "prete">;
  titre: string;
  accent: string;
};

const COLONNES: Colonne[] = [
  { statut: "nouvelle", titre: "NOUVELLES COMMANDES", accent: "text-primary" },
  { statut: "en_preparation", titre: "EN PRÉPARATION", accent: "text-warning" },
  { statut: "prete", titre: "PRÊTES", accent: "text-success" },
];

function minutesEcoulees(iso: string, maintenant: number) {
  return Math.max(0, Math.floor((maintenant - new Date(iso).getTime()) / 60000));
}

function chrono(iso: string, maintenant: number) {
  const total = Math.max(0, Math.floor((maintenant - new Date(iso).getTime()) / 1000));
  const heures = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secondes = total % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(secondes).padStart(2, "0");
  if (heures >= 24) return "+24 h";
  return heures > 0 ? `${heures}:${mm}:${ss}` : `${mm}:${ss}`;
}

function EcranCuisine() {
  const espace = useEspace();
  const { t } = useI18n();
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [lignes, setLignes] = useState<Record<string, LigneCommande[]>>({});
  const [chargement, setChargement] = useState(true);
  const [connecte, setConnecte] = useState(false);
  const [enLigne, setEnLigne] = useState(true);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [ticketCommande, setTicketCommande] = useState<Commande | null>(null);
  const wakeLock = useWakeLock();

  // Chronomètres dynamiques.
  useEffect(() => {
    const id = window.setInterval(() => setMaintenant(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const chargerLignes = useCallback(async (commandeIds: string[]) => {
    if (commandeIds.length === 0) return;
    const { data } = await supabase
      .from("lignes_commande")
      .select("*")
      .in("commande_id", commandeIds);
    const parCommande: Record<string, LigneCommande[]> = {};
    ((data as LigneCommande[]) ?? []).forEach((l) => {
      (parCommande[l.commande_id] ??= []).push(l);
    });
    setLignes((actuel) => ({ ...actuel, ...parCommande }));
  }, []);

  const recharger = useCallback(async () => {
    const { data, error } = await supabase
      .from("commandes")
      .select("*")
      .in("statut", ["nouvelle", "en_preparation", "prete"])
      .order("numero", { ascending: true })
      .limit(120);
    if (error) return;
    const liste = (data as Commande[]) ?? [];
    setCommandes(liste);
    setChargement(false);
    await chargerLignes(liste.map((c) => c.id));
  }, [chargerLignes]);

  useEffect(() => {
    void recharger();
  }, [recharger]);

  useEffect(() => {
    setEnLigne(navigator.onLine);
    const versEnLigne = () => {
      setEnLigne(true);
      void recharger();
    };
    const versHorsLigne = () => setEnLigne(false);
    window.addEventListener("online", versEnLigne);
    window.addEventListener("offline", versHorsLigne);
    return () => {
      window.removeEventListener("online", versEnLigne);
      window.removeEventListener("offline", versHorsLigne);
    };
  }, [recharger]);

  useEffect(() => {
    const channel = supabase
      .channel("commandes-cuisine")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "commandes" },
        (payload) => {
          const commande = payload.new as Commande;
          setCommandes((actuel) =>
            actuel.some((c) => c.id === commande.id)
              ? actuel
              : [...actuel, commande].sort((a, b) => a.numero - b.numero),
          );
          void chargerLignes([commande.id]);
          jouerBip();
          vibrerAlerte();
          toast.info(`Nouvelle commande #${commande.numero} — ${libelleTable(commande)}`);
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "commandes" },
        (payload) => {
          const commande = payload.new as Commande;
          const actif =
            commande.statut === "nouvelle" ||
            commande.statut === "en_preparation" ||
            commande.statut === "prete";
          setCommandes((actuel) => {
            const sans = actuel.filter((c) => c.id !== commande.id);
            if (!actif) return sans;
            return [...sans, commande].sort((a, b) => a.numero - b.numero);
          });
          if (actif) void chargerLignes([commande.id]);
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "lignes_commande" },
        (payload) => {
          const ligne = payload.new as LigneCommande;
          setLignes((actuel) => {
            const existantes = actuel[ligne.commande_id] ?? [];
            if (existantes.some((l) => l.id === ligne.id)) return actuel;
            return { ...actuel, [ligne.commande_id]: [...existantes, ligne] };
          });
        },
      )
      .subscribe((statut) => setConnecte(statut === "SUBSCRIBED"));

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [chargerLignes]);

  const majStatut = useCallback(async (commande: Commande, statut: StatutCommande) => {
    setCommandes((actuel) =>
      actuel.map((c) => (c.id === commande.id ? ({ ...c, statut } as Commande) : c)),
    );
    const { error } = await supabase.from("commandes").update({ statut }).eq("id", commande.id);
    if (error) {
      setCommandes((actuel) => actuel.map((c) => (c.id === commande.id ? commande : c)));
      toast.error("Impossible de mettre à jour la commande. Réessayez.");
      return;
    }
    if (statut === "prete") {
      toast.success(
        `Commande #${commande.numero} prête — le serveur est prévenu (${libelleTable(commande)}).`,
      );
    }
  }, []);

  const parStatut = useMemo(() => {
    const groupes: Record<Colonne["statut"], Commande[]> = {
      nouvelle: [],
      en_preparation: [],
      prete: [],
    };
    commandes.forEach((c) => {
      if (c.statut === "nouvelle" || c.statut === "en_preparation" || c.statut === "prete") {
        groupes[c.statut].push(c);
      }
    });
    return groupes;
  }, [commandes]);

  return (
    <div className="bg-background pb-12">
      <div className="border-b bg-card/50 px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground md:text-3xl">
              {t.cuisine.heading}
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              {t.cuisine.subheading}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ModalPinEmploye
              restaurantId={espace?.restaurant?.id}
              espaceKey="cuisine"
              nomParDefaut={espace?.nom_complet}
            />
            {wakeLock.active ? (
              <span
                title="Écran maintenu allumé"
                aria-label="Écran maintenu allumé"
                className="inline-flex size-7 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400"
              >
                <Sun className="size-3.5" />
              </span>
            ) : null}
            <span
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium",
                !enLigne
                  ? "bg-destructive/10 text-destructive"
                  : connecte
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {enLigne ? <Radio className="size-3.5" /> : <CloudOff className="size-3.5" />}
              {!enLigne ? t.common.offline : connecte ? t.common.liveActive : t.common.connecting}
            </span>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1800px] space-y-6 px-4 py-6">
        <section className="grid gap-4 sm:grid-cols-3">
          <Compteur
            icone={<Bell className="size-5" />}
            libelle={t.cuisine.newOrders}
            valeur={parStatut.nouvelle.length}
            classe="border-primary/40 bg-primary/10 text-primary"
          />
          <Compteur
            icone={<Flame className="size-5" />}
            libelle={t.cuisine.preparing}
            valeur={parStatut.en_preparation.length}
            classe="border-warning/40 bg-warning/10 text-warning"
          />
          <Compteur
            icone={<ChefHat className="size-5" />}
            libelle={t.cuisine.ready}
            valeur={parStatut.prete.length}
            classe="border-success/40 bg-success/10 text-success"
          />
        </section>

        {chargement ? (
          <div className="grid gap-4 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-72 w-full rounded-3xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {COLONNES.map((colonne) => {
              const liste = parStatut[colonne.statut];
              const titreColonne =
                colonne.statut === "nouvelle"
                  ? t.cuisine.newOrders
                  : colonne.statut === "en_preparation"
                    ? t.cuisine.preparing
                    : t.cuisine.ready;
              return (
                <section
                  key={colonne.statut}
                  className="rounded-3xl border bg-card/60 p-3 shadow-sm"
                >
                  <div className="flex items-center justify-between px-2 py-2">
                    <h2
                      className={cn(
                        "font-display text-lg font-extrabold tracking-wide md:text-xl",
                        colonne.accent,
                      )}
                    >
                      {titreColonne}
                    </h2>
                    <span className="grid size-9 place-items-center rounded-full bg-secondary font-display text-base font-bold tabular-nums">
                      {liste.length}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {liste.length === 0 ? (
                      <p className="rounded-2xl border border-dashed py-12 text-center text-sm text-muted-foreground">
                        {t.cuisine.emptyColumn}
                      </p>
                    ) : (
                      liste.map((commande) => (
                        <CarteCuisine
                          key={commande.id}
                          commande={commande}
                          lignes={lignes[commande.id] ?? []}
                          maintenant={maintenant}
                          onMaj={majStatut}
                          onImprimer={setTicketCommande}
                        />
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      <TicketImpression
        ouvert={!!ticketCommande}
        onFermer={() => setTicketCommande(null)}
        commande={ticketCommande}
        lignes={ticketCommande ? (lignes[ticketCommande.id] ?? []) : []}
        restaurant={{
          nom: espace?.restaurant?.nom ?? "Cuisine",
          adresse: espace?.restaurant?.adresse ?? null,
          telephone: espace?.restaurant?.telephone ?? null,
        }}
        modeInitial="cuisine"
        modesAutorises={["cuisine"]}
        formatInitial="80mm"
      />
    </div>
  );
}

function Compteur({
  icone,
  libelle,
  valeur,
  classe,
}: {
  icone: React.ReactNode;
  libelle: string;
  valeur: number;
  classe: string;
}) {
  return (
    <div className={cn("flex items-center justify-between rounded-3xl border p-5", classe)}>
      <span className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide">
        {icone} {libelle}
      </span>
      <span className="font-display text-4xl font-extrabold leading-none">{valeur}</span>
    </div>
  );
}

function CarteCuisine({
  commande,
  lignes,
  maintenant,
  onMaj,
  onImprimer,
}: {
  commande: Commande;
  lignes: LigneCommande[];
  maintenant: number;
  onMaj: (commande: Commande, statut: StatutCommande) => Promise<void>;
  onImprimer: (commande: Commande) => void;
}) {
  const { t } = useI18n();
  const minutes = minutesEcoulees(commande.created_at, maintenant);
  const alerte = minutes >= SEUIL_ROUGE ? "rouge" : minutes >= SEUIL_ORANGE ? "orange" : null;

  return (
    <article
      className={cn(
        "rounded-2xl border-2 bg-background p-4 shadow-sm transition-colors",
        alerte === "rouge"
          ? "border-destructive bg-destructive/5"
          : alerte === "orange"
            ? "border-warning bg-warning/5"
            : "border-border",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-2xl font-extrabold leading-none">#{commande.numero}</p>
          {estCommandeDistance(commande) ? (
            <div className="mt-1.5">
              <BadgeTypeCommande commande={commande} />
            </div>
          ) : (
            <p className="mt-1 font-display text-lg font-bold">{libelleTable(commande)}</p>
          )}
          <BlocContactClient commande={commande} compact />
          <p className="mt-0.5 text-xs text-muted-foreground">
            Commandée à {heureCourte(commande.created_at)}
          </p>
        </div>
        <div className="text-right">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-lg font-bold tabular-nums",
              alerte === "rouge"
                ? "bg-destructive text-destructive-foreground"
                : alerte === "orange"
                  ? "bg-warning/20 text-warning"
                  : "bg-secondary",
            )}
          >
            <Timer className="size-4" />
            {chrono(commande.created_at, maintenant)}
          </span>
          <p className="mt-1 text-xs font-medium">
            {alerte === "rouge"
              ? "Attente prolongée !"
              : alerte === "orange"
                ? "Attention au délai"
                : LIBELLE_STATUT[commande.statut]}
          </p>
        </div>
      </div>

      <ul className="mt-3 space-y-2 border-t pt-3">
        {lignes.map((l) => {
          const opts = normaliserOptionsChoisies(l.options_choisies);
          return (
            <li key={l.id} className="flex items-start gap-2">
              <span className="grid min-w-9 place-items-center rounded-lg bg-primary/15 px-2 py-0.5 font-display text-base font-bold text-primary">
                {l.quantite}×
              </span>
              <div className="min-w-0 flex-1">
                <span className="block text-lg font-semibold leading-snug">{l.nom_plat}</span>
                {opts.length > 0 ? (
                  <ul className="mt-0.5 space-y-0.5 text-sm font-semibold text-primary">
                    {opts.map((o, idx) => (
                      <li key={`${l.id}-kopt-${idx}`}>
                        ▸ {o.groupe ? `${o.groupe} : ` : ""}
                        {o.nom}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          );
        })}
        {lignes.length === 0 ? (
          <li className="text-sm text-muted-foreground">Détail en cours de chargement…</li>
        ) : null}
      </ul>

      {commande.note ? (
        <p className="mt-3 rounded-xl border border-warning/40 bg-warning/10 p-3 text-base">
          <span className="font-bold">Instructions : </span>
          {commande.note}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <Badge variant="outline" className="rounded-full text-xs">
          {LIBELLE_STATUT[commande.statut]}
        </Badge>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="min-h-[38px] rounded-full text-xs active:scale-[0.98]"
          onClick={() => onImprimer(commande)}
        >
          <Printer className="size-3.5" /> {t.common.printTicket}
        </Button>
      </div>

      {commande.statut === "nouvelle" ? (
        <Button
          size="lg"
          className="mt-3 h-14 w-full rounded-2xl text-lg font-bold active:scale-[0.98]"
          onClick={() => void onMaj(commande, "en_preparation")}
        >
          <Flame className="size-5" /> {t.cuisine.startBtn}
        </Button>
      ) : null}

      {commande.statut === "en_preparation" ? (
        <Button
          size="lg"
          className="mt-3 h-14 w-full rounded-2xl bg-success text-lg font-bold text-success-foreground hover:bg-success/90 active:scale-[0.98]"
          onClick={() => void onMaj(commande, "prete")}
        >
          <ChefHat className="size-5" /> {t.cuisine.readyBtn}
        </Button>
      ) : null}

      {commande.statut === "prete" ? (
        <p className="mt-3 rounded-2xl bg-success/15 p-3 text-center text-base font-bold text-success">
          {t.cuisine.ready}
        </p>
      ) : null}
    </article>
  );
}
