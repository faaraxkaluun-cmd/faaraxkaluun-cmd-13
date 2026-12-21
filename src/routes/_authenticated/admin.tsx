import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Bell,
  BellOff,
  CheckCheck,
  Clock,
  CreditCard,
  Radio,
  Utensils,
  ArrowLeft,
  History,
  LayoutList,
  ChevronDown,
  BadgeCheck,
  Hourglass,
  Ban,
  CloudOff,
  Printer,
  RefreshCw,
  Tag,
  Users,
  UtensilsCrossed,
  BarChart3,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { TicketImpression } from "@/components/TicketImpression";
import { GestionPlats } from "@/components/admin/GestionPlats";
import { GestionBoutique } from "@/components/admin/GestionBoutique";
import { GestionAbonnement } from "@/components/admin/GestionAbonnement";
import { GestionPromosFidelite } from "@/components/admin/GestionPromosFidelite";
import { GestionEquipe } from "@/components/admin/GestionEquipe";
import { RapportsFinanciers } from "@/components/admin/RapportsFinanciers";
import { MessageAbonnement } from "@/components/admin/MessageAbonnement";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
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
  formatFdj,
  heureCourte,
  ilYA,
  jouerBip,
  LIBELLE_PAIEMENT,
  LIBELLE_STATUT,
  LIBELLE_STATUT_PAIEMENT,
  resumeOptionsChoisies,
  type Commande,
  type LigneCommande,
  libelleTable,
} from "@/lib/menu";
import { useEspace } from "@/lib/use-espace";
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
import { validerPaiementMobile } from "@/lib/paiements.functions";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Administration — Commandes en temps réel | Dalbo QR" },
      {
        name: "description",
        content:
          "Tableau de bord du restaurant : commandes numérotées en direct, historique par table, filtres En attente / Payé / Servi, annulation et mode hors ligne.",
      },
      { property: "og:title", content: "Administration — Commandes en temps réel" },
      {
        property: "og:description",
        content:
          "Recevez les commandes instantanément, filtrez par statut, annulez et travaillez même sans réseau.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: VueAdmin,
});

type Filtre = "toutes" | "en_attente" | "paye" | "servie" | "annulee";
type Onglet =
  "direct" | "historique" | "menu" | "boutique" | "promos" | "rapports" | "equipe" | "abonnement";

const FILTRES: [Filtre, string][] = [
  ["toutes", "Toutes"],
  ["en_attente", "En attente"],
  ["paye", "Payé"],
  ["servie", "Servi"],
  ["annulee", "Annulée"],
];

function correspond(commande: Commande, filtre: Filtre) {
  if (filtre === "toutes") return true;
  if (filtre === "servie") return commande.statut === "servie";
  if (filtre === "annulee") return commande.statut === "annulee";
  if (filtre === "paye") return commande.statut_paiement === "paye";
  return commande.statut_paiement === "en_attente";
}

function VueAdmin() {
  const espace = useEspace();
  const { t } = useI18n();
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [lignes, setLignes] = useState<Record<string, LigneCommande[]>>({});
  const [chargement, setChargement] = useState(true);
  const [son, setSon] = useState(true);
  const [onglet, setOnglet] = useState<Onglet>("direct");
  const [filtre, setFiltre] = useState<Filtre>("toutes");
  const [connecte, setConnecte] = useState(false);
  const [enLigne, setEnLigne] = useState(true);
  const [enAttente, setEnAttente] = useState(0);
  const [synchro, setSynchro] = useState(false);
  const [tablesOuvertes, setTablesOuvertes] = useState<Record<number, boolean>>({});
  const [ticketCommande, setTicketCommande] = useState<Commande | null>(null);
  const [, setTick] = useState(0);
  const sonRef = useRef(son);
  sonRef.current = son;

  const location = useLocation();
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (
        tab === "menu" ||
        tab === "boutique" ||
        tab === "historique" ||
        tab === "direct" ||
        tab === "promos" ||
        tab === "rapports" ||
        tab === "equipe" ||
        tab === "abonnement"
      ) {
        setOnglet(tab as Onglet);
      }
    }
  }, [location.search]);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 30000);
    return () => window.clearInterval(id);
  }, []);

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

  /** Rejoue la file locale puis recharge l'état serveur (résolution des conflits). */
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
      void synchroniser();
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
  }, [synchroniser]);

  useEffect(() => {
    const channel = supabase
      .channel("commandes-admin")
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
          if (sonRef.current) jouerBip();
          toast.success(`Commande #${commande.numero} — ${libelleTable(commande)}`, {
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

  const majLocal = useCallback((id: string, champs: Partial<Commande>) => {
    setCommandes((actuel) => actuel.map((c) => (c.id === id ? { ...c, ...champs } : c)));
  }, []);

  const majCommande = useCallback(async (id: string, champs: ChampsMaj) => {
    // Mise à jour optimiste immédiate.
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

  const filtrees = useMemo(
    () => commandes.filter((c) => correspond(c, filtre)),
    [commandes, filtre],
  );

  const enCours = useMemo(
    () => filtrees.filter((c) => c.statut === "nouvelle" || c.statut === "en_preparation"),
    [filtrees],
  );

  const parTable = useMemo(() => {
    const groupes = new Map<number, Commande[]>();
    filtrees.forEach((c) => {
      const liste = groupes.get(c.numero_table) ?? [];
      liste.push(c);
      groupes.set(c.numero_table, liste);
    });
    return [...groupes.entries()].sort((a, b) => a[0] - b[0]);
  }, [filtrees]);

  const actives = commandes.filter((c) => c.statut === "nouvelle" || c.statut === "en_preparation");
  const chiffreJour = commandes
    .filter(
      (c) =>
        c.statut !== "annulee" &&
        new Date(c.created_at).toDateString() === new Date().toDateString(),
    )
    .reduce((s, c) => s + c.total_fdj, 0);

  const compteurs: Record<Filtre, number> = {
    toutes: commandes.length,
    en_attente: commandes.filter((c) => c.statut_paiement === "en_attente").length,
    paye: commandes.filter((c) => c.statut_paiement === "paye").length,
    servie: commandes.filter((c) => c.statut === "servie").length,
    annulee: commandes.filter((c) => c.statut === "annulee").length,
  };

  return (
    <div className="bg-background pb-12">
      <div className="px-4 md:px-6">
        <MessageAbonnement />
      </div>
      <div className="border-b bg-card/50 px-4 py-4 md:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {t.admin.heading}
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{t.admin.subheading}</p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void rechargerTout()}
              className="h-9 gap-1.5 text-xs active:scale-[0.98]"
              title={t.common.refresh}
            >
              <RefreshCw className={cn("size-3.5", chargement && "animate-spin")} />
              <span className="hidden sm:inline">{t.common.refresh}</span>
            </Button>
            <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border bg-background px-2.5 text-xs text-muted-foreground hover:text-foreground">
              {son ? <Bell className="size-3.5 text-primary" /> : <BellOff className="size-3.5" />}
              <span className="hidden text-[11px] font-medium sm:inline">
                {son ? t.common.soundOn : t.common.soundOff}
              </span>
              <Switch
                checked={son}
                onCheckedChange={setSon}
                aria-label="Notification sonore"
                className="scale-75"
              />
            </label>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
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
                <strong>{t.admin.offlineBanner}</strong>
              ) : (
                <strong>
                  {enAttente} {t.admin.pendingSync}
                </strong>
              )}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="min-h-[40px] rounded-full"
              disabled={!enLigne || synchro}
              onClick={() => void synchroniser()}
            >
              <RefreshCw className={cn("size-4", synchro && "animate-spin")} />
              {t.admin.syncBtn}
            </Button>
          </div>
        ) : null}

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard label={t.admin.activeOrders} valeur={String(actives.length)} icone={Clock} />
          <StatCard label={t.admin.todayTotal} valeur={formatFdj(chiffreJour)} icone={CreditCard} />
          <StatCard label={t.admin.served} valeur={String(compteurs.servie)} icone={CheckCheck} />
        </section>

        <div className="flex flex-nowrap gap-1.5 overflow-x-auto rounded-2xl border bg-card p-1.5 shadow-sm scrollbar-none sm:flex-wrap sm:rounded-full">
          {(
            [
              ["direct", t.admin.tabs.direct, LayoutList],
              ["historique", t.admin.tabs.historique, History],
              ["menu", t.admin.tabs.menu, UtensilsCrossed],
              ["boutique", t.admin.tabs.boutique, UtensilsCrossed],
              ["promos", t.admin.tabs.promos, Tag],
              ["rapports", t.admin.tabs.rapports, BarChart3],
              ["equipe", t.admin.tabs.equipe, Users],
              ["abonnement", t.admin.tabs.abonnement, CreditCard],
            ] as [Onglet, string, typeof History][]
          ).map(([valeur, libelle, Icone]) => (
            <button
              key={valeur}
              type="button"
              onClick={() => setOnglet(valeur)}
              className={cn(
                "inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.98] sm:flex-1 sm:text-sm",
                onglet === valeur
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-foreground/80 hover:bg-secondary hover:text-foreground",
              )}
            >
              <Icone className="size-4 shrink-0" /> {libelle}
            </button>
          ))}
        </div>

        {(onglet === "direct" || onglet === "historique") && (
          <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 scrollbar-none sm:flex-wrap">
            {FILTRES.map(([valeur]) => (
              <button
                key={valeur}
                type="button"
                onClick={() => setFiltre(valeur)}
                className={cn(
                  "inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.98]",
                  filtre === valeur
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "bg-card hover:bg-secondary",
                )}
              >
                {t.admin.filters[valeur]}
                <span
                  className={cn(
                    "rounded-full px-2 text-xs tabular-nums",
                    filtre === valeur ? "bg-primary-foreground/20" : "bg-secondary",
                  )}
                >
                  {compteurs[valeur]}
                </span>
              </button>
            ))}
          </div>
        )}

        {onglet === "abonnement" ? (
          <GestionAbonnement />
        ) : onglet === "equipe" ? (
          <GestionEquipe />
        ) : onglet === "rapports" ? (
          <RapportsFinanciers />
        ) : onglet === "promos" ? (
          <GestionPromosFidelite />
        ) : onglet === "boutique" ? (
          <GestionBoutique />
        ) : onglet === "menu" ? (
          <GestionPlats />
        ) : chargement ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-40 w-full rounded-3xl" />
            ))}
          </div>
        ) : onglet === "direct" ? (
          <section className="space-y-3">
            {enCours.length === 0 ? (
              <VideMessage texte={t.admin.emptyOrders} />
            ) : (
              enCours.map((commande) => (
                <CarteCommande
                  key={commande.id}
                  commande={commande}
                  lignes={lignes[commande.id] ?? []}
                  onMaj={majCommande}
                  onMajLocal={majLocal}
                  onImprimer={setTicketCommande}
                />
              ))
            )}
          </section>
        ) : (
          <section className="space-y-3">
            {parTable.length === 0 ? (
              <VideMessage texte={t.admin.emptyHistory} />
            ) : (
              parTable.map(([table, liste]) => {
                const ouvert = tablesOuvertes[table] ?? true;
                const totalTable = liste
                  .filter((c) => c.statut !== "annulee")
                  .reduce((s, c) => s + c.total_fdj, 0);
                return (
                  <div key={table} className="overflow-hidden rounded-3xl border bg-card">
                    <button
                      type="button"
                      onClick={() =>
                        setTablesOuvertes((actuel) => ({ ...actuel, [table]: !ouvert }))
                      }
                      className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-secondary/60"
                    >
                      <span className="flex items-center gap-3">
                        <span className="grid size-10 place-items-center rounded-2xl bg-sidebar text-sidebar-primary">
                          <Utensils className="size-4" />
                        </span>
                        <span>
                          <span className="block font-display text-lg font-bold">
                            {table === 0 ? "Commandes en ligne" : `Table ${table}`}
                          </span>
                          <span className="block text-xs text-muted-foreground">
                            {liste.length} commande{liste.length > 1 ? "s" : ""} ·{" "}
                            {formatFdj(totalTable)}
                          </span>
                        </span>
                      </span>
                      <ChevronDown
                        className={cn("size-5 transition-transform", ouvert && "rotate-180")}
                      />
                    </button>
                    {ouvert ? (
                      <div className="space-y-3 border-t bg-background/40 p-3">
                        {liste.map((commande) => (
                          <CarteCommande
                            key={commande.id}
                            commande={commande}
                            lignes={lignes[commande.id] ?? []}
                            onMaj={majCommande}
                            onMajLocal={majLocal}
                            onImprimer={setTicketCommande}
                            compacte
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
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
        modeInitial="client"
        modesAutorises={["client", "cuisine"]}
        formatInitial="80mm"
      />
    </div>
  );
}

function VideMessage({ texte }: { texte: string }) {
  return (
    <p className="rounded-3xl border border-dashed py-16 text-center text-sm text-muted-foreground">
      {texte}
    </p>
  );
}

function CarteCommande({
  commande,
  lignes,
  onMaj,
  onMajLocal,
  onImprimer,
  compacte = false,
}: {
  commande: Commande;
  lignes: LigneCommande[];
  onMaj: (id: string, champs: ChampsMaj) => Promise<void>;
  onMajLocal: (id: string, champs: Partial<Commande>) => void;
  onImprimer: (commande: Commande) => void;
  compacte?: boolean;
}) {
  const { t } = useI18n();
  const validerMobile = useServerFn(validerPaiementMobile);
  const annulee = commande.statut === "annulee";

  async function encaisserCommande() {
    if (commande.mode_paiement === "especes") {
      await onMaj(commande.id, { statut_paiement: "paye" });
      return;
    }
    try {
      const res = await validerMobile({
        data: {
          commandeId: commande.id,
          mode: commande.mode_paiement,
          decision: "paye",
          reference: commande.reference_paiement,
          telephone: commande.telephone_paiement,
        },
      });
      if (res.modeMock) {
        await onMaj(commande.id, { statut_paiement: "paye" });
      } else {
        onMajLocal(commande.id, {
          statut_paiement: "paye",
          paiement_verifie_at: res.paiement_verifie_at,
        });
        toast.success(`Paiement ${LIBELLE_PAIEMENT[commande.mode_paiement]} confirmé`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Validation du paiement impossible.");
    }
  }

  return (
    <article
      className={cn(
        "rounded-3xl border bg-card p-5 shadow-sm transition-colors",
        commande.statut === "nouvelle" && "border-primary/50 bg-primary/5",
        annulee && "border-destructive/40 bg-destructive/5 opacity-90",
        compacte && "shadow-none",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid min-w-12 place-items-center rounded-2xl bg-sidebar px-2 py-2 text-sidebar-primary">
            <span className="text-[10px] uppercase tracking-widest opacity-70">N°</span>
            <span className="font-display text-lg font-bold leading-none">{commande.numero}</span>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold">{libelleTable(commande)}</h2>
            <p className="text-xs text-muted-foreground">
              {heureCourte(commande.created_at)} · {ilYA(commande.created_at)}
            </p>
            {commande.type_commande && commande.type_commande !== "sur_place" ? (
              <p className="mt-1 text-xs">
                {commande.nom_client ? `${commande.nom_client} · ` : ""}
                <a
                  href={`tel:${commande.telephone_client ?? ""}`}
                  className="font-medium underline"
                >
                  {commande.telephone_client}
                </a>
                {commande.adresse_livraison ? ` · ${commande.adresse_livraison}` : ""}
              </p>
            ) : null}
          </div>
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

      <div className="mt-3 flex flex-wrap gap-2">
        <Badge
          variant={annulee ? "destructive" : commande.statut === "servie" ? "secondary" : "default"}
          className="rounded-full"
        >
          {LIBELLE_STATUT[commande.statut]}
        </Badge>
        <Badge
          variant="outline"
          className={cn(
            "rounded-full",
            commande.statut_paiement === "paye"
              ? "border-success/50 text-success"
              : "border-warning/60 text-warning",
          )}
        >
          {LIBELLE_STATUT_PAIEMENT[commande.statut_paiement]}
        </Badge>
      </div>

      <ul className="mt-4 space-y-1.5 border-t pt-3 text-sm">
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

      {commande.mode_paiement !== "especes" && commande.reference_paiement ? (
        <RecuPaiementMobile commande={commande} onMajLocal={onMajLocal} />
      ) : null}

      {commande.note ? (
        <p className="mt-3 rounded-2xl bg-secondary p-3 text-sm">
          <span className="font-semibold">Note : </span>
          {commande.note}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-[40px] rounded-full active:scale-[0.98]"
          onClick={() => onImprimer(commande)}
        >
          <Printer className="size-4" /> {t.common.printTicket}
        </Button>
        {commande.statut === "nouvelle" ? (
          <Button
            variant="outline"
            className="min-h-[40px] rounded-full active:scale-[0.98]"
            onClick={() => void onMaj(commande.id, { statut: "en_preparation" })}
          >
            <Clock className="size-4" /> {t.admin.markPreparing}
          </Button>
        ) : null}
        {commande.statut !== "servie" && !annulee ? (
          <Button
            className="min-h-[40px] rounded-full active:scale-[0.98]"
            onClick={() =>
              void onMaj(commande.id, {
                statut: "servie",
                servie_at: new Date().toISOString(),
              })
            }
          >
            <CheckCheck className="size-4" /> {t.admin.markServed}
          </Button>
        ) : null}
        {commande.statut === "servie" || annulee ? (
          <Button
            variant="outline"
            className="min-h-[40px] rounded-full active:scale-[0.98]"
            onClick={() => void onMaj(commande.id, { statut: "en_preparation", servie_at: null })}
          >
            <Hourglass className="size-4" /> {t.admin.reopen}
          </Button>
        ) : null}
        {commande.statut_paiement === "en_attente" && !annulee ? (
          <Button
            variant="outline"
            className="min-h-[40px] rounded-full active:scale-[0.98]"
            onClick={() => void encaisserCommande()}
          >
            <BadgeCheck className="size-4" /> {t.admin.collect}
          </Button>
        ) : null}
        {!annulee ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                className="min-h-[40px] rounded-full text-destructive hover:bg-destructive/10"
              >
                <Ban className="size-4" /> {t.admin.cancelOrder}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Annuler la commande #{commande.numero} ?</AlertDialogTitle>
                <AlertDialogDescription>
                  Le client ({libelleTable(commande)}) sera prévenue immédiatement et la commande (
                  {formatFdj(commande.total_fdj)}) ne sera plus comptée dans le total du jour. Cette
                  action peut être annulée en rouvrant la commande.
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
        ) : null}
      </div>
    </article>
  );
}

function StatCard({
  label,
  valeur,
  icone: Icone,
}: {
  label: string;
  valeur: string;
  icone: typeof Clock;
}) {
  return (
    <div className="rounded-3xl border bg-card p-4 shadow-sm transition-shadow duration-200 hover:shadow-md">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icone className="size-4 shrink-0" />
        <span className="truncate text-xs font-medium">{label}</span>
      </div>
      <p className="mt-2 font-display text-2xl font-extrabold tabular-nums sm:text-3xl">{valeur}</p>
    </div>
  );
}

function RecuPaiementMobile({
  commande,
  onMajLocal,
}: {
  commande: Commande;
  onMajLocal: (id: string, champs: Partial<Commande>) => void;
}) {
  const validerMobile = useServerFn(validerPaiementMobile);
  const [enCours, setEnCours] = useState(false);
  const verifie = commande.statut_paiement === "paye";

  if (commande.mode_paiement === "especes") return null;
  const modeNumerique = commande.mode_paiement;
  const libelleMode = LIBELLE_PAIEMENT[modeNumerique];

  async function decider(valide: boolean) {
    setEnCours(true);
    try {
      const statutCible = valide ? "paye" : "echoue";
      const res = await validerMobile({
        data: {
          commandeId: commande.id,
          mode: modeNumerique,
          decision: statutCible,
          reference: commande.reference_paiement,
          telephone: commande.telephone_paiement,
        },
      });
      if (res.modeMock) {
        if (valide) {
          const { error: e1 } = await supabase.from("paiements").insert({
            commande_id: commande.id,
            restaurant_id: commande.restaurant_id,
            fournisseur: modeNumerique,
            reference: commande.reference_paiement ?? "",
            telephone: commande.telephone_paiement ?? null,
            montant_fdj: commande.total_fdj,
            statut: "reussi",
            message: "Vérifié manuellement",
          });
          if (e1) {
            toast.error(
              e1.code === "23505"
                ? `Ce code ${libelleMode} a déjà été utilisé pour une autre commande.`
                : "Impossible d'enregistrer le reçu.",
            );
            return;
          }
        }
        const { error } = await supabase
          .from("commandes")
          .update({
            statut_paiement: statutCible,
            paiement_verifie_at: res.paiement_verifie_at,
          })
          .eq("id", commande.id);
        if (error) throw error;
      }
      onMajLocal(commande.id, {
        statut_paiement: statutCible,
        paiement_verifie_at: res.paiement_verifie_at,
      });
      toast.success(valide ? `Paiement ${libelleMode} confirmé` : `Paiement ${libelleMode} refusé`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Mise à jour impossible. Réessayez.");
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="mt-3 rounded-2xl border border-dashed bg-secondary/60 p-3 text-sm">
      <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
        Reçu {libelleMode}
      </p>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
        <dt className="text-muted-foreground">Code transaction</dt>
        <dd className="text-right font-mono font-semibold">{commande.reference_paiement}</dd>
        <dt className="text-muted-foreground">Téléphone</dt>
        <dd className="text-right">{commande.telephone_paiement ?? "—"}</dd>
        <dt className="text-muted-foreground">Montant attendu</dt>
        <dd className="text-right font-semibold">{formatFdj(commande.total_fdj)}</dd>
        <dt className="text-muted-foreground">Envoyé à</dt>
        <dd className="text-right">{heureCourte(commande.created_at)}</dd>
        {commande.paiement_verifie_at ? (
          <>
            <dt className="text-muted-foreground">Vérifié à</dt>
            <dd className="text-right">{heureCourte(commande.paiement_verifie_at)}</dd>
          </>
        ) : null}
      </dl>
      {!verifie && commande.statut_paiement !== "echoue" ? (
        <div className="mt-3 flex gap-2">
          <Button
            size="sm"
            className="rounded-full"
            disabled={enCours}
            onClick={() => void decider(true)}
          >
            <BadgeCheck className="size-4" /> Confirmer le paiement
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="rounded-full text-destructive"
            disabled={enCours}
            onClick={() => void decider(false)}
          >
            Refuser
          </Button>
        </div>
      ) : null}
    </div>
  );
}
