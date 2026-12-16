import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Minus,
  Plus,
  ShoppingBasket,
  QrCode,
  Utensils,
  Banknote,
  Smartphone,
  Wallet,
  CheckCircle2,
  ChefHat,
  Copy,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PhotoPlatFlottante, resoudreImagePlat } from "@/components/PhotoPlatFlottante";
import { cn } from "@/lib/utils";
import {
  formatFdj,
  genererJetonSuivi,
  LIBELLE_PAIEMENT,
  LIBELLE_STATUT_PAIEMENT,
  type Categorie,
  type Commande,
  type ModePaiement,
  type Plat,
  type StatutCommande,
} from "@/lib/menu";

import type { Tables } from "@/integrations/supabase/types";
import { dateCourte, jourLocal, offreValide } from "@/lib/offres";
import { InstallAppButton } from "@/components/InstallAppButton";

const CLE_SUIVIS = "qr_client_commandes_v2";

type SuiviJeton = { id: string; jeton: string };

const LIBELLE_SUIVI: Record<StatutCommande, string> = {
  nouvelle: "reçue par la cuisine",
  en_preparation: "en préparation",
  prete: "prête, elle arrive à votre table",
  servie: "servie, bon appétit !",
  annulee: "annulée",
};

function lireSuivis(): SuiviJeton[] {
  if (typeof window === "undefined") return [];
  try {
    const brut = JSON.parse(window.localStorage.getItem(CLE_SUIVIS) ?? "[]") as unknown[];
    return brut.filter(
      (x): x is SuiviJeton =>
        !!x &&
        typeof x === "object" &&
        typeof (x as SuiviJeton).id === "string" &&
        typeof (x as SuiviJeton).jeton === "string" &&
        (x as SuiviJeton).jeton.length >= 24,
    );
  } catch {
    return [];
  }
}

function ajouterSuivi(id: string, jeton: string) {
  if (typeof window === "undefined") return;
  const liste = [{ id, jeton }, ...lireSuivis().filter((x) => x.id !== id)].slice(0, 10);
  window.localStorage.setItem(CLE_SUIVIS, JSON.stringify(liste));
}

export const Route = createFileRoute("/r/$slug/")({
  validateSearch: (s: Record<string, unknown>) => ({
    table: s["table"] ? Number(s["table"]) || undefined : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Menu QR & commande à table — Speedy Menu Pro" },
      {
        name: "description",
        content:
          "Consultez la carte du restaurant, choisissez votre table, commandez et payez en D-Money, Waafi ou espèces. Prix en FDJ.",
      },
      { property: "og:title", content: "Menu QR & commande à table — Speedy Menu Pro" },
      {
        property: "og:description",
        content:
          "Carte digitale du restaurant : entrées, plats, grillades, desserts et boissons. Commande et paiement depuis votre téléphone.",
      },
    ],
  }),
  component: VueClient,
});

const MODES: { valeur: ModePaiement; icone: typeof Banknote; sousTitre: string }[] = [
  {
    valeur: "dmoney",
    icone: Smartphone,
    sousTitre: "Code de transaction vérifié par le restaurant",
  },
  { valeur: "waafi", icone: Wallet, sousTitre: "Portefeuille Waafi" },
  { valeur: "especes", icone: Banknote, sousTitre: "À régler au serveur" },
];

type LignePanier = { plat: Plat; quantite: number };

function VueClient() {
  const { slug } = Route.useParams();
  const { table: tableQr } = Route.useSearch();
  const [resto, setResto] = useState<
    | {
        id: string;
        nom: string;
        adresse: string | null;
        telephone: string | null;
        logo_url: string | null;
        statut_abonnement: string;
      }
    | null
    | undefined
  >(undefined);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [plats, setPlats] = useState<Plat[]>([]);
  const [chargement, setChargement] = useState(true);
  const [categorieActive, setCategorieActive] = useState<string | null>(null);
  const [table, setTable] = useState<number | null>(tableQr ?? null);
  const [panier, setPanier] = useState<LignePanier[]>([]);
  const [panierOuvert, setPanierOuvert] = useState(false);
  const [mode, setMode] = useState<ModePaiement>("dmoney");
  const [note, setNote] = useState("");
  const [refDmoney, setRefDmoney] = useState("");
  const [telDmoney, setTelDmoney] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [confirmee, setConfirmee] = useState<{ table: number; total: number } | null>(null);
  const [suivis, setSuivis] = useState<Commande[]>([]);
  const [offres, setOffres] = useState<Tables<"offres">[]>([]);
  const [platApercu, setPlatApercu] = useState<Plat | null>(null);

  // Suivi temps réel des commandes passées depuis cet appareil.
  useEffect(() => {
    const suivisLocaux = lireSuivis();
    if (suivisLocaux.length === 0) return;
    let actif = true;
    void (async () => {
      const { data } = await supabase.rpc("suivi_commandes", { _suivis: suivisLocaux });
      if (actif) setSuivis((data as Commande[]) ?? []);
    })();
    const minuteur = window.setInterval(async () => {
      const suivisActuels = lireSuivis();
      if (suivisActuels.length === 0) return;
      const { data } = await supabase.rpc("suivi_commandes", { _suivis: suivisActuels });
      if (!actif || !data) return;
      (data as Commande[]).forEach((c) =>
        window.dispatchEvent(new CustomEvent("suivi-maj", { detail: c })),
      );
    }, 15000);
    return () => {
      actif = false;
      window.clearInterval(minuteur);
    };
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("suivi-client")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "commandes" },
        (payload) => majSuivi(payload.new as Commande),
      )
      .subscribe();
    const surMaj = (e: Event) => majSuivi((e as CustomEvent<Commande>).detail);
    window.addEventListener("suivi-maj", surMaj);
    function majSuivi(commande: Commande) {
      if (!lireSuivis().some((s) => s.id === commande.id)) return;
      setSuivis((actuel) => {
        const precedente = actuel.find((c) => c.id === commande.id);
        if (
          precedente &&
          (precedente.statut !== commande.statut ||
            precedente.statut_paiement !== commande.statut_paiement)
        ) {
          if (commande.statut === "annulee") {
            toast.error(`Commande #${commande.numero} annulée par le restaurant`, {
              description:
                "Votre commande ne sera pas préparée. Rapprochez-vous du serveur : aucun montant ne vous sera facturé.",
              id: `${commande.id}-annulee`,
              duration: 12000,
            });
          } else {
            toast.info(`Commande #${commande.numero} : ${LIBELLE_SUIVI[commande.statut]}`, {
              id: `${commande.id}-${commande.statut}-${commande.statut_paiement}`,
              description: LIBELLE_STATUT_PAIEMENT[commande.statut_paiement],
            });
          }
        }
        return actuel.some((c) => c.id === commande.id)
          ? actuel.map((c) => (c.id === commande.id ? commande : c))
          : [commande, ...actuel];
      });
    }
    return () => {
      window.removeEventListener("suivi-maj", surMaj);
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    let actif = true;
    void (async () => {
      const { data: r } = await supabase
        .from("restaurants")
        .select("id, nom, adresse, telephone, logo_url, statut_abonnement")
        .eq("slug", slug)
        .maybeSingle();
      if (!actif) return;
      setResto(r ?? null);
      if (!r) {
        setChargement(false);
        return;
      }
      const [cats, dishes, promos] = await Promise.all([
        supabase.from("categories").select("*").eq("restaurant_id", r.id).order("ordre"),
        supabase.from("plats").select("*").eq("restaurant_id", r.id).order("ordre"),
        supabase
          .from("offres")
          .select("*")
          .eq("restaurant_id", r.id)
          .eq("actif", true)
          .order("date_fin"),
      ]);
      if (!actif) return;
      setOffres((promos.data ?? []).filter((o) => offreValide(o)));
      setCategories((cats.data as Categorie[]) ?? []);
      setPlats((dishes.data as Plat[]) ?? []);
      setCategorieActive(((cats.data as Categorie[]) ?? [])[0]?.id ?? null);
      setChargement(false);
    })();
    return () => {
      actif = false;
    };
  }, [slug]);

  const total = useMemo(
    () => panier.reduce((somme, l) => somme + l.plat.prix_fdj * l.quantite, 0),
    [panier],
  );
  const nbArticles = useMemo(() => panier.reduce((n, l) => n + l.quantite, 0), [panier]);

  function ajouter(plat: Plat) {
    setPanier((actuel) => {
      const existe = actuel.find((l) => l.plat.id === plat.id);
      if (existe) {
        return actuel.map((l) => (l.plat.id === plat.id ? { ...l, quantite: l.quantite + 1 } : l));
      }
      return [...actuel, { plat, quantite: 1 }];
    });
  }

  function retirer(platId: string) {
    setPanier((actuel) =>
      actuel
        .map((l) => (l.plat.id === platId ? { ...l, quantite: l.quantite - 1 } : l))
        .filter((l) => l.quantite > 0),
    );
  }

  async function copierTelephoneRestaurant() {
    if (!resto?.telephone) return;
    try {
      await navigator.clipboard.writeText(resto.telephone);
      toast.success("Numéro du restaurant copié !");
    } catch {
      toast.error("Impossible de copier le numéro.");
    }
  }

  async function envoyerCommande() {
    if (!table) {
      toast.error("Choisissez d'abord votre numéro de table.");
      return;
    }
    if (panier.length === 0) return;
    const ref = refDmoney.trim().toUpperCase();
    const tel = telDmoney.replace(/\s+/g, "");
    if (mode === "dmoney" && (ref.length < 4 || !/^\+?\d{8,12}$/.test(tel))) {
      toast.error("Indiquez le code de transaction D-Money et votre numéro de téléphone.");
      return;
    }
    const restaurantId = resto?.id ?? "";
    setEnvoi(true);
    try {
      const nouvelId = crypto.randomUUID();
      const jeton = genererJetonSuivi();
      const { error: erreurInsert } = await supabase.from("commandes").insert({
        id: nouvelId,
        restaurant_id: restaurantId,
        numero_table: table,
        total_fdj: total,
        mode_paiement: mode,
        statut_paiement: "en_attente",
        reference_paiement: mode === "dmoney" ? ref : null,
        telephone_paiement: mode === "dmoney" ? tel : null,
        statut: "nouvelle",
        note: note.trim() ? note.trim() : null,
        jeton_suivi: jeton,
      });
      if (erreurInsert) throw erreurInsert;

      const { error: erreurLignes } = await supabase.from("lignes_commande").insert(
        panier.map((l) => ({
          commande_id: nouvelId,
          restaurant_id: restaurantId,
          plat_id: l.plat.id,
          nom_plat: l.plat.nom,
          quantite: l.quantite,
          prix_unitaire_fdj: l.plat.prix_fdj,
          jeton_suivi: jeton,
        })),
      );
      if (erreurLignes) throw erreurLignes;

      const { data: lues, error } = await supabase.rpc("suivi_commandes", {
        _suivis: [{ id: nouvelId, jeton }],
      });
      const commande = (lues as Commande[] | null)?.[0];
      if (error || !commande) throw error ?? new Error("Commande non créée");

      ajouterSuivi(commande.id, jeton);
      setSuivis((actuel) => [commande as Commande, ...actuel]);
      setConfirmee({ table, total: commande.total_fdj });

      setPanier([]);
      setNote("");
      setRefDmoney("");
      setTelDmoney("");
      setPanierOuvert(false);
      toast.success("Commande envoyée en cuisine !");
    } catch (e) {
      const msg =
        e && typeof e === "object" && "message" in e
          ? String((e as { message: string }).message)
          : "";
      toast.error(
        msg.includes("ne prend pas") ? msg : "Impossible d'envoyer la commande. Réessayez.",
      );
    } finally {
      setEnvoi(false);
    }
  }

  const platsAffiches = plats.filter((p) => p.categorie_id === categorieActive);

  if (resto === null) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6 text-center">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Restaurant introuvable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Vérifiez le QR code ou demandez au serveur.
          </p>
          <Link to="/" className="mt-4 inline-block text-sm underline">
            Speedy Menu Pro
          </Link>
        </div>
      </div>
    );
  }
  const suspendu = resto ? ["suspendu", "expire"].includes(resto.statut_abonnement) : false;

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="texture-grain relative overflow-hidden bg-sidebar px-5 pb-10 pt-8 text-sidebar-foreground">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full bg-sidebar-accent px-3 py-1 text-xs font-medium uppercase tracking-widest">
              <QrCode className="size-3.5" /> Menu QR
            </span>
            <div className="flex items-center gap-3">
              <InstallAppButton />
              <Link
                to="/auth"
                className="text-xs font-medium text-sidebar-foreground/70 underline underline-offset-4 hover:text-sidebar-primary"
              >
                Espace restaurant
              </Link>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            {resto?.logo_url ? (
              <img src={resto.logo_url} alt="" className="size-14 rounded-2xl object-cover" />
            ) : null}
            <h1 className="text-4xl font-extrabold leading-tight">{resto?.nom ?? "…"}</h1>
          </div>
          <p className="mt-2 max-w-md text-sm text-sidebar-foreground/75">
            {resto?.adresse ? `${resto.adresse} — ` : ""}Commandez depuis votre table, payez en
            D-Money, Waafi ou espèces.
          </p>
          {suspendu ? (
            <p className="mt-3 rounded-xl bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground">
              Les commandes en ligne sont momentanément indisponibles. Adressez-vous au serveur.
            </p>
          ) : null}
        </div>
      </header>

      <main className="mx-auto -mt-6 max-w-2xl space-y-6 px-4">
        {suivis.length > 0 ? (
          <section className="space-y-2 rounded-3xl border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-bold">Suivi de vos commandes</h2>
            {suivis.map((c) => (
              <div
                key={c.id}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border p-3 text-sm",
                  c.statut === "annulee"
                    ? "border-destructive/50 bg-destructive/10"
                    : c.statut === "servie"
                      ? "border-success/40 bg-success/10"
                      : "bg-secondary",
                )}
              >
                <span>
                  <span className="block font-semibold">
                    Commande #{c.numero} · Table {c.numero_table}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {c.statut === "annulee"
                      ? "Annulée par le restaurant — rien ne vous sera facturé."
                      : `Statut : ${LIBELLE_SUIVI[c.statut]} · ${LIBELLE_STATUT_PAIEMENT[c.statut_paiement]}`}
                  </span>
                </span>
                <span className="whitespace-nowrap font-display font-bold">
                  {formatFdj(c.total_fdj)}
                </span>
              </div>
            ))}
          </section>
        ) : null}

        <section className="rounded-3xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Utensils className="size-4 text-primary" />
            <h2 className="text-sm font-bold">Votre table</h2>
          </div>
          <div className="mt-3 grid grid-cols-6 gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setTable(n)}
                className={cn(
                  "aspect-square rounded-xl border text-sm font-bold transition-colors",
                  table === n
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {table
              ? `Table ${table} sélectionnée.`
              : "Sélectionnez le numéro affiché sur votre table."}
          </p>
        </section>

        {offres.length > 0 ? (
          <section
            aria-label="Offres du moment"
            className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1"
          >
            {offres.map((o) => (
              <article
                key={o.id}
                className="min-w-[85%] snap-start rounded-3xl border border-primary/40 bg-primary/5 p-4 sm:min-w-[60%]"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge>{o.badge}</Badge>
                  {o.date_fin === jourLocal() ? (
                    <Badge variant="secondary" className="bg-accent text-accent-foreground">
                      Dernier jour
                    </Badge>
                  ) : null}
                </div>
                <h3 className="mt-2 font-bold">{o.titre}</h3>
                {o.description ? (
                  <p className="mt-1 text-sm text-muted-foreground">{o.description}</p>
                ) : null}
                <p className="mt-2 text-xs font-medium text-primary">
                  Valable jusqu'au {dateCourte(o.date_fin)}
                </p>
              </article>
            ))}
          </section>
        ) : null}

        <nav className="sticky top-0 z-20 -mx-4 bg-background/90 px-4 py-3 backdrop-blur">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {chargement
              ? Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-9 w-28 rounded-full" />
                ))
              : categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategorieActive(c.id)}
                    className={cn(
                      "whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors",
                      categorieActive === c.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-card text-foreground hover:bg-secondary",
                    )}
                  >
                    {c.nom}
                  </button>
                ))}
          </div>
        </nav>

        <section className="grid gap-7 pt-5 sm:grid-cols-2">
          {chargement ? (
            Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-64 w-full rounded-3xl" />
            ))
          ) : platsAffiches.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground sm:col-span-2">
              Aucun plat dans cette catégorie.
            </p>
          ) : (
            platsAffiches.map((plat) => {
              const ligne = panier.find((l) => l.plat.id === plat.id);
              return (
                <article
                  key={plat.id}
                  className="group flex flex-col rounded-3xl border bg-card pb-4 shadow-sm transition-shadow duration-300 hover:shadow-lg"
                >
                  <PhotoPlatFlottante
                    src={plat.image_url}
                    alt={plat.nom}
                    onClick={() => setPlatApercu(plat)}
                  />
                  <div className="flex flex-1 flex-col px-4 pt-3">
                    <h3 className="text-base font-bold leading-snug">{plat.nom}</h3>
                    {plat.description ? (
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {plat.description}
                      </p>
                    ) : null}
                    <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                      <span className="font-display text-lg font-bold tabular-nums text-primary">
                        {formatFdj(plat.prix_fdj)}
                      </span>
                      {ligne ? (
                        <div className="flex items-center gap-2 rounded-full border bg-secondary p-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-8 rounded-full"
                            onClick={() => retirer(plat.id)}
                            aria-label={`Retirer un ${plat.nom}`}
                          >
                            <Minus className="size-4" />
                          </Button>
                          <span className="w-4 text-center text-sm font-bold tabular-nums">
                            {ligne.quantite}
                          </span>
                          <Button
                            size="icon"
                            className="size-8 rounded-full"
                            onClick={() => ajouter(plat)}
                            aria-label={`Ajouter un ${plat.nom}`}
                          >
                            <Plus className="size-4" />
                          </Button>
                        </div>
                      ) : (
                        <Button className="rounded-full" size="sm" onClick={() => ajouter(plat)}>
                          <Plus className="size-4" /> Ajouter
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>

        {confirmee ? (
          <section className="rounded-3xl border border-success/40 bg-success/10 p-5 text-center">
            <CheckCircle2 className="mx-auto size-8 text-success" />
            <h2 className="mt-2 text-lg font-bold">Commande confirmée</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Table {confirmee.table} — {formatFdj(confirmee.total)}. La cuisine a été prévenue.
            </p>
          </section>
        ) : null}
      </main>

      {nbArticles > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
          <Button
            className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between rounded-2xl px-5 text-base"
            onClick={() => setPanierOuvert(true)}
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBasket className="size-5" />
              Voir ma commande ({nbArticles})
            </span>
            <span className="font-bold">{formatFdj(total)}</span>
          </Button>
        </div>
      ) : null}

      <Sheet open={panierOuvert} onOpenChange={setPanierOuvert}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader className="text-left">
            <SheetTitle className="font-display text-2xl">Votre commande</SheetTitle>
            <SheetDescription>
              {table ? `Table ${table}` : "Aucune table sélectionnée"}
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 px-4 pb-6">
            <ul className="divide-y rounded-2xl border bg-card">
              {panier.map((l) => (
                <li key={l.plat.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{l.plat.nom}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFdj(l.plat.prix_fdj)} × {l.quantite}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="outline"
                      className="size-7 rounded-full"
                      onClick={() => retirer(l.plat.id)}
                      aria-label="Retirer"
                    >
                      <Minus className="size-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      className="size-7 rounded-full"
                      onClick={() => ajouter(l.plat)}
                      aria-label="Ajouter"
                    >
                      <Plus className="size-3.5" />
                    </Button>
                  </div>
                  <span className="w-20 text-right text-sm font-bold">
                    {formatFdj(l.plat.prix_fdj * l.quantite)}
                  </span>
                </li>
              ))}
            </ul>

            <div>
              <h3 className="mb-2 text-sm font-bold">Mode de paiement</h3>
              <div className="grid gap-2">
                {MODES.map(({ valeur, icone: Icone, sousTitre }) => (
                  <button
                    key={valeur}
                    type="button"
                    onClick={() => setMode(valeur)}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors",
                      mode === valeur
                        ? "border-primary bg-primary/5"
                        : "bg-card hover:bg-secondary",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-9 place-items-center rounded-xl",
                        mode === valeur
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-secondary-foreground",
                      )}
                    >
                      <Icone className="size-4" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-semibold">
                        {LIBELLE_PAIEMENT[valeur]}
                      </span>
                      <span className="block text-xs text-muted-foreground">{sousTitre}</span>
                    </span>
                    {mode === valeur ? <CheckCircle2 className="size-5 text-primary" /> : null}
                  </button>
                ))}
              </div>
            </div>

            {mode === "dmoney" || mode === "waafi" ? (
              <div className="space-y-3 rounded-2xl border border-primary/40 bg-primary/5 p-3">
                <p className="text-sm font-semibold">
                  {mode === "dmoney" ? "Payer avec D-Money" : "Payer avec Waafi"}
                </p>
                {resto?.telephone ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border bg-background px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Numéro du restaurant</p>
                      <p className="truncate font-mono text-sm font-bold">{resto.telephone}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void copierTelephoneRestaurant()}
                    >
                      <Copy className="size-3.5" />
                      Copier
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Numéro du restaurant non renseigné — demandez-le au serveur.
                  </p>
                )}
                {mode === "dmoney" ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Envoyez {formatFdj(total)} au restaurant depuis l'application D-Money, puis
                      saisissez le code de transaction reçu par SMS. Le restaurant vérifiera le
                      reçu.
                    </p>
                    <Input
                      value={telDmoney}
                      onChange={(e) => setTelDmoney(e.target.value)}
                      placeholder="Votre numéro D-Money (ex. 77 12 34 56)"
                      inputMode="tel"
                    />
                    <Input
                      value={refDmoney}
                      onChange={(e) => setRefDmoney(e.target.value)}
                      placeholder="Code de transaction (ex. DM8F3K2Q)"
                      className="uppercase"
                    />
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Envoyez {formatFdj(total)} sur ce numéro depuis votre portefeuille Waafi.
                  </p>
                )}
              </div>
            ) : null}

            <div>
              <h3 className="mb-2 text-sm font-bold">Note pour la cuisine</h3>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Sans piment, cuisson à point…"
                rows={2}
              />
            </div>

            <div className="flex items-center justify-between rounded-2xl bg-secondary p-4">
              <span className="text-sm font-medium">Total</span>
              <span className="font-display text-xl font-bold">{formatFdj(total)}</span>
            </div>

            <Button
              className="h-13 w-full rounded-2xl py-6 text-base"
              disabled={envoi || !table}
              onClick={() => void envoyerCommande()}
            >
              <ChefHat className="size-5" />
              {envoi ? "Envoi en cours…" : `Commander · ${LIBELLE_PAIEMENT[mode]}`}
            </Button>
            {!table ? (
              <Badge variant="secondary" className="w-full justify-center py-2">
                Sélectionnez votre table pour valider
              </Badge>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={!!platApercu} onOpenChange={(ouvert) => !ouvert && setPlatApercu(null)}>
        <DialogContent className="overflow-hidden rounded-3xl p-0 sm:max-w-md">
          {platApercu ? (
            <>
              {resoudreImagePlat(platApercu.image_url) ? (
                <div className="aspect-[4/3] w-full overflow-hidden bg-secondary">
                  <img
                    src={resoudreImagePlat(platApercu.image_url) ?? ""}
                    alt={platApercu.nom}
                    referrerPolicy="no-referrer"
                    className="size-full object-cover"
                  />
                </div>
              ) : null}
              <div className="space-y-4 p-6">
                <DialogHeader className="text-left">
                  <DialogTitle className="font-display text-2xl font-extrabold">
                    {platApercu.nom}
                  </DialogTitle>
                  {platApercu.description ? (
                    <DialogDescription className="text-sm">
                      {platApercu.description}
                    </DialogDescription>
                  ) : null}
                </DialogHeader>
                <div className="flex items-center justify-between gap-4 pt-1">
                  <span className="font-display text-2xl font-extrabold tabular-nums text-primary">
                    {formatFdj(platApercu.prix_fdj)}
                  </span>
                  <Button
                    className="rounded-full px-5"
                    onClick={() => {
                      ajouter(platApercu);
                      toast.success(`${platApercu.nom} ajouté à votre commande`);
                      setPlatApercu(null);
                    }}
                  >
                    <Plus className="size-4" /> Ajouter au panier
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
