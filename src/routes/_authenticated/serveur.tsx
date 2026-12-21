import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRightLeft,
  Ban,
  CheckCheck,
  ChefHat,
  Clock,
  CloudOff,
  Printer,
  Radio,
  RefreshCw,
  ShoppingBag,
  Sun,
  UtensilsCrossed,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TicketImpression } from "@/components/TicketImpression";
import { ModalChangerTable } from "@/components/ModalChangerTable";
import { BandeauAppelsServeur } from "@/components/BandeauAppelsServeur";
import { BadgeTypeCommande, BlocContactClient } from "@/components/InfoCommandeDistance";
import { ModalPinEmploye } from "@/components/ModalPinEmploye";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import {
  estCommandeDistance,
  formatFdj,
  heureCourte,
  ilYA,
  jouerBip,
  vibrerAlerte,
  LIBELLE_PAIEMENT,
  LIBELLE_STATUT,
  LIBELLE_STATUT_PAIEMENT,
  resumeOptionsChoisies,
  type Commande,
  type LigneCommande,
  type StatutCommande,
  libelleTable,
} from "@/lib/menu";
import { useEspace } from "@/lib/use-espace";
import { useWakeLock } from "@/lib/use-wake-lock";
import {
  ecrireCacheCommandes,
  ecrireCacheLignes,
  ecrireFile,
  empiler,
  lireCacheCommandes,
  lireCacheLignes,
  lireFile,
  type ChampsMaj,
} from "@/lib/offline-queue";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/serveur")({
  head: () => ({
    meta: [
      { title: "Vue Serveur — Commandes par table | Dalbo QR" },
      {
        name: "description",
        content:
          "Vue salle du restaurant : commandes regroupées par table avec actions rapides Servie et Annuler.",
      },
      { property: "og:title", content: "Vue Serveur — Commandes par table" },
      {
        property: "og:description",
        content:
          "Suivez les commandes de chaque table en temps réel et mettez-les à jour d'un geste.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VueServeur,
});

function VueServeur() {
  const espace = useEspace();
  const { t } = useI18n();
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [lignes, setLignes] = useState<Record<string, LigneCommande[]>>({});
  const [chargement, setChargement] = useState(true);
  const [connecte, setConnecte] = useState(false);
  const [enLigne, setEnLigne] = useState(true);
  const [enAttente, setEnAttente] = useState(0);
  const [synchro, setSynchro] = useState(false);
  const [tablesOuvertes, setTablesOuvertes] = useState<Record<number, boolean>>({});
  const [ticketCommande, setTicketCommande] = useState<Commande | null>(null);
  const [commandeTableCible, setCommandeTableCible] = useState<Commande | null>(null);
  const wakeLock = useWakeLock();
  /** Derniers statuts connus, pour n'alerter qu'au passage réel en « Prête ». */
  const statutsRef = useRef<Record<string, StatutCommande>>({});

  useEffect(() => {
    commandes.forEach((c) => {
      statutsRef.current[c.id] ??= c.statut;
    });
  }, [commandes]);

  // Cache local : affichage immédiat même hors ligne.
  useEffect(() => {
    const cache = lireCacheCommandes();
    if (cache.length > 0) {
      setCommandes(cache);
      setLignes(lireCacheLignes());
      setChargement(false);
    }
    setEnAttente(lireFile().length);
    setEnLigne(navigator.onLine);
  }, []);

  useEffect(() => {
    if (commandes.length > 0) ecrireCacheCommandes(commandes);
  }, [commandes]);
  useEffect(() => {
    if (Object.keys(lignes).length > 0) ecrireCacheLignes(lignes);
  }, [lignes]);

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

  const rechargerTout = useCallback(async () => {
    const { data, error } = await supabase
      .from("commandes")
      .select("*")
      .order("numero", { ascending: false })
      .limit(200);
    if (error) return false;
    const liste = (data as Commande[]) ?? [];
    setCommandes(liste);
    setChargement(false);
    await chargerLignes(liste.map((c) => c.id));
    return true;
  }, [chargerLignes]);

  useEffect(() => {
    void rechargerTout();
  }, [rechargerTout]);

  const synchroniser = useCallback(async () => {
    const file = lireFile();
    if (file.length === 0) {
      setEnAttente(0);
      return;
    }
    setSynchro(true);
    const restantes = [...file];
    for (const operation of file) {
      const { error } = await supabase
        .from("commandes")
        .update(operation.champs)
        .eq("id", operation.commandeId);
      if (error) break;
      restantes.shift();
    }
    ecrireFile(restantes);
    setEnAttente(restantes.length);
    const ok = await rechargerTout();
    setSynchro(false);
    if (restantes.length === 0 && ok) {
      toast.success(`${file.length} modification(s) synchronisée(s).`);
    } else if (restantes.length > 0) {
      toast.error("Synchronisation incomplète, nouvelle tentative au retour du réseau.");
    }
  }, [rechargerTout]);

  useEffect(() => {
    function versEnLigne() {
      setEnLigne(true);
      if (lireFile().length > 0) {
        void synchroniser();
      } else {
        void rechargerTout();
      }
    }
    function versHorsLigne() {
      setEnLigne(false);
    }
    window.addEventListener("online", versEnLigne);
    window.addEventListener("offline", versHorsLigne);
    if (navigator.onLine) void synchroniser();
    return () => {
      window.removeEventListener("online", versEnLigne);
      window.removeEventListener("offline", versHorsLigne);
    };
  }, [synchroniser, rechargerTout]);

  useEffect(() => {
    const channel = supabase
      .channel("commandes-serveur")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "commandes" },
        (payload) => {
          const commande = payload.new as Commande;
          setCommandes((actuel) =>
            actuel.some((c) => c.id === commande.id)
              ? actuel
              : [commande, ...actuel].sort((a, b) => b.numero - a.numero),
          );
          void chargerLignes([commande.id]);
          jouerBip();
          vibrerAlerte();
          toast.info(`Nouvelle commande #${commande.numero} — ${libelleTable(commande)}`, {
            description: formatFdj(commande.total_fdj),
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "commandes" },
        (payload) => {
          const commande = payload.new as Commande;
          setCommandes((actuel) => actuel.map((c) => (c.id === commande.id ? commande : c)));
          const deja = statutsRef.current[commande.id];
          statutsRef.current[commande.id] = commande.statut;
          if (commande.statut === "prete" && deja !== "prete") {
            jouerBip();
            vibrerAlerte();
            toast.success(
              `Commande #${commande.numero} PRÊTE — à remettre (${libelleTable(commande)})`,
              { duration: 15000 },
            );
          }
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

  const majCommande = useCallback(async (id: string, champs: ChampsMaj) => {
    setCommandes((actuel) =>
      actuel.map((c) => (c.id === id ? ({ ...c, ...champs } as Commande) : c)),
    );

    if (!navigator.onLine) {
      setEnAttente(empiler(id, champs).length);
      toast.info("Hors ligne — modification enregistrée et envoyée au retour du réseau.");
      return;
    }

    const { error } = await supabase.from("commandes").update(champs).eq("id", id);
    if (error) {
      setEnAttente(empiler(id, champs).length);
      toast.warning("Réseau instable — modification mise en file d'attente.");
    }
  }, []);

  const parTable = useMemo(() => {
    const groupes = new Map<number, Commande[]>();
    commandes.forEach((c) => {
      const liste = groupes.get(c.numero_table) ?? [];
      liste.push(c);
      groupes.set(c.numero_table, liste);
    });
    return [...groupes.entries()].sort((a, b) => a[0] - b[0]);
  }, [commandes]);

  const commandesActives = useMemo(
    () => commandes.filter((c) => c.statut === "nouvelle" || c.statut === "en_preparation"),
    [commandes],
  );

  return (
    <div className="bg-background pb-12">
      <div className="border-b bg-card/50 px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t.serveur.heading}
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              {t.serveur.subheading}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ModalPinEmploye
              restaurantId={espace?.restaurant?.id}
              espaceKey="serveur"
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

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-5">
        <BandeauAppelsServeur restaurantId={espace?.restaurant?.id} channelSuffix="serveur" />

        {!enLigne || enAttente > 0 ? (
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-3 rounded-3xl border p-4",
              enLigne
                ? "border-warning/50 bg-warning/10"
                : "border-destructive/40 bg-destructive/10",
            )}
          >
            <p className="text-sm">
              {!enLigne ? (
                <>
                  <strong>Mode hors ligne.</strong> Les commandes restent visibles et vos actions
                  seront envoyées au retour du réseau.
                </>
              ) : (
                <>
                  <strong>{enAttente} modification(s) en attente</strong> de synchronisation.
                </>
              )}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="rounded-full"
              disabled={!enLigne || synchro}
              onClick={() => void synchroniser()}
            >
              <RefreshCw className={cn("size-4", synchro && "animate-spin")} />
              Synchroniser
            </Button>
          </div>
        ) : null}

        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-3xl border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="size-4" />
              <span className="text-xs font-medium">{t.admin.activeOrders}</span>
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
              {commandesActives.length}
            </p>
          </div>
          <div className="rounded-3xl border bg-card p-5 shadow-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <UtensilsCrossed className="size-4" />
              <span className="text-xs font-medium">{t.common.table}</span>
            </div>
            <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">
              {parTable.length}
            </p>
          </div>
        </section>

        {chargement ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-48 w-full rounded-3xl" />
            ))}
          </div>
        ) : parTable.length === 0 ? (
          <p className="rounded-3xl border border-dashed py-16 text-center text-sm text-muted-foreground">
            {t.serveur.empty}
          </p>
        ) : (
          <section className="space-y-4">
            {parTable.map(([table, liste]) => {
              const ouvert = tablesOuvertes[table] ?? true;
              const activesTable = liste.filter(
                (c) => c.statut === "nouvelle" || c.statut === "en_preparation",
              );
              const totalTable = activesTable.reduce((s, c) => s + c.total_fdj, 0);
              return (
                <div key={table} className="overflow-hidden rounded-3xl border bg-card shadow-sm">
                  <button
                    type="button"
                    onClick={() => setTablesOuvertes((actuel) => ({ ...actuel, [table]: !ouvert }))}
                    className="flex w-full items-center justify-between gap-3 bg-secondary/40 p-4 text-left hover:bg-secondary/70"
                  >
                    <span className="flex items-center gap-3">
                      <span className="grid size-12 place-items-center rounded-2xl bg-sidebar text-sidebar-primary">
                        {table === 0 ? (
                          <ShoppingBag className="size-5" />
                        ) : (
                          <span className="font-display text-lg font-bold">{table}</span>
                        )}
                      </span>
                      <span>
                        <span className="block font-display text-lg font-bold">
                          {table === 0 ? "Livraison & Retrait" : `Table ${table}`}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {activesTable.length} active{activesTable.length > 1 ? "s" : ""} ·{" "}
                          {liste.length} commande{liste.length > 1 ? "s" : ""} ·{" "}
                          {formatFdj(totalTable)}
                        </span>
                      </span>
                    </span>
                    <span
                      className={cn(
                        "text-xs font-medium",
                        activesTable.length > 0 ? "text-success" : "text-muted-foreground",
                      )}
                    >
                      {ouvert ? "Réduire" : "Déplier"}
                    </span>
                  </button>
                  {ouvert ? (
                    <div className="space-y-3 border-t p-3">
                      {liste.map((commande) => (
                        <CarteCommandeServeur
                          key={commande.id}
                          commande={commande}
                          lignes={lignes[commande.id] ?? []}
                          onMaj={majCommande}
                          onImprimer={setTicketCommande}
                          onChangerTable={setCommandeTableCible}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </section>
        )}
      </main>

      <TicketImpression
        ouvert={!!ticketCommande}
        onFermer={() => setTicketCommande(null)}
        commande={ticketCommande}
        lignes={ticketCommande ? (lignes[ticketCommande.id] ?? []) : []}
        restaurant={{
          nom: espace?.restaurant?.nom ?? "Restaurant",
          adresse: espace?.restaurant?.adresse ?? null,
          telephone: espace?.restaurant?.telephone ?? null,
        }}
        modeInitial="cuisine"
        modesAutorises={["cuisine", "client"]}
        formatInitial="80mm"
      />

      <ModalChangerTable
        ouvert={!!commandeTableCible}
        commande={commandeTableCible}
        onFermer={() => setCommandeTableCible(null)}
        onConfirme={(commandeId, nouvelleTable) =>
          setCommandes((actuel) =>
            actuel.map((c) => (c.id === commandeId ? { ...c, numero_table: nouvelleTable } : c)),
          )
        }
      />
    </div>
  );
}

function CarteCommandeServeur({
  commande,
  lignes,
  onMaj,
  onImprimer,
  onChangerTable,
}: {
  commande: Commande;
  lignes: LigneCommande[];
  onMaj: (id: string, champs: ChampsMaj) => Promise<void>;
  onImprimer: (commande: Commande) => void;
  onChangerTable: (commande: Commande) => void;
}) {
  const annulee = commande.statut === "annulee";
  const servie = commande.statut === "servie";
  const terminee = annulee || servie;

  return (
    <article
      className={cn(
        "rounded-2xl border bg-background p-4 transition-colors",
        commande.statut === "nouvelle" && "border-primary/40 bg-primary/5",
        commande.statut === "en_preparation" && "border-warning/40 bg-warning/5",
        commande.statut === "prete" && "border-success/60 bg-success/10",
        annulee && "border-destructive/30 bg-destructive/5 opacity-80",
        servie && "border-success/30 bg-success/5 opacity-80",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <div className="grid min-w-12 place-items-center rounded-xl bg-sidebar px-2 py-2 text-sidebar-primary">
              <span className="text-[10px] uppercase tracking-widest opacity-70">N°</span>
              <span className="font-display text-lg font-bold leading-none">{commande.numero}</span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {estCommandeDistance(commande) ? <BadgeTypeCommande commande={commande} /> : null}
                <p className="text-xs text-muted-foreground">
                  {heureCourte(commande.created_at)} · {ilYA(commande.created_at)}
                </p>
              </div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Badge
                  variant={annulee ? "destructive" : servie ? "secondary" : "default"}
                  className="rounded-full text-[10px]"
                >
                  {LIBELLE_STATUT[commande.statut]}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-full text-[10px]",
                    commande.statut_paiement === "paye"
                      ? "border-success/50 text-success"
                      : "border-warning/60 text-warning",
                  )}
                >
                  {LIBELLE_STATUT_PAIEMENT[commande.statut_paiement]}
                </Badge>
              </div>
            </div>
          </div>
          <BlocContactClient commande={commande} />
        </div>
        <div className="text-right">
          <p className={cn("font-display text-xl font-bold", annulee && "line-through")}>
            {formatFdj(commande.total_fdj)}
          </p>
          <p className="text-xs text-muted-foreground">
            {LIBELLE_PAIEMENT[commande.mode_paiement]}
          </p>
        </div>
      </div>

      <ul className="mt-3 space-y-1.5 border-t pt-3 text-sm">
        {lignes.map((l) => {
          const resume = resumeOptionsChoisies(l.options_choisies);
          return (
            <li key={l.id} className="flex justify-between gap-3">
              <div className="min-w-0">
                <span>
                  <span className="font-semibold text-primary">{l.quantite}×</span> {l.nom_plat}
                </span>
                {resume ? <p className="pl-5 text-xs text-primary">{resume}</p> : null}
              </div>
              <span className="shrink-0 text-muted-foreground">
                {formatFdj(l.prix_unitaire_fdj * l.quantite)}
              </span>
            </li>
          );
        })}
        {lignes.length === 0 ? (
          <li className="text-xs text-muted-foreground">Aucun détail enregistré.</li>
        ) : null}
      </ul>

      {commande.note ? (
        <p className="mt-3 rounded-xl bg-secondary p-2.5 text-sm">
          <span className="font-semibold">Note : </span>
          {commande.note}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="rounded-full"
          onClick={() => onImprimer(commande)}
        >
          <Printer className="size-4" /> Imprimer ticket
        </Button>
        {commande.statut_paiement !== "paye" && !annulee && !estCommandeDistance(commande) ? (
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => onChangerTable(commande)}
          >
            <ArrowRightLeft className="size-4" /> Changer de table
          </Button>
        ) : null}
        {!terminee ? (
          <Button
            className="flex-1 rounded-full"
            onClick={() =>
              void onMaj(commande.id, {
                statut: "servie",
                servie_at: new Date().toISOString(),
              })
            }
          >
            <CheckCheck className="size-4" /> Servie
          </Button>
        ) : null}
        {servie ? (
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => void onMaj(commande.id, { statut: "en_preparation", servie_at: null })}
          >
            <Clock className="size-4" /> Rouvrir
          </Button>
        ) : null}
        {!annulee ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                className="rounded-full text-destructive hover:bg-destructive/10"
              >
                <Ban className="size-4" /> Annuler
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Annuler la commande #{commande.numero} ?</AlertDialogTitle>
                <AlertDialogDescription>
                  Le client ({libelleTable(commande)}) sera prévenue immédiatement et la commande (
                  {formatFdj(commande.total_fdj)}) ne sera plus comptée.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Retour</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => void onMaj(commande.id, { statut: "annulee", servie_at: null })}
                >
                  Confirmer l'annulation
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => void onMaj(commande.id, { statut: "en_preparation", servie_at: null })}
          >
            <ChefHat className="size-4" /> Rouvrir
          </Button>
        )}
      </div>
    </article>
  );
}
