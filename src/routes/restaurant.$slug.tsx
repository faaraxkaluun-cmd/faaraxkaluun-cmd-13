import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Bike,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CartePlatMenu } from "@/components/CartePlatMenu";
import { resoudreImagePlat } from "@/components/PhotoPlatFlottante";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  estModePaiementNumerique,
  estRestaurantOuvert,
  formatFdj,
  genererJetonSuivi,
  LIBELLE_PAIEMENT,
  lienWhatsAppClient,
  modesPaiementActifs,
  type Categorie,
  type ComptesPaiementConfig,
  type ModePaiement,
  type Plat,
  type StatutCommande,
} from "@/lib/menu";
import { InstallAppButton } from "@/components/InstallAppButton";
import { chargerMetaRestaurant, construireHeadRestaurant } from "@/lib/seo-restaurant";

export const Route = createFileRoute("/restaurant/$slug")({
  loader: ({ params }) => chargerMetaRestaurant(params.slug),
  head: ({ params, loaderData }) =>
    construireHeadRestaurant({
      slug: params.slug,
      chemin: `/restaurant/${encodeURIComponent(params.slug)}`,
      meta: loaderData,
      variante: "boutique",
    }),
  component: Boutique,
});

type Resto = {
  id: string;
  nom: string;
  description: string | null;
  logo_url: string | null;
  photo_url: string | null;
  horaires: string | null;
  horaires_auto?: boolean | null;
  heure_ouverture?: string | null;
  heure_fermeture?: string | null;
  jours_fermes?: number[] | null;
  fidelite_active?: boolean | null;
  adresse: string | null;
  telephone: string | null;
  statut_abonnement: string;
  boutique_active: boolean;
  livraison_active: boolean;
  frais_livraison_fdj: number;
  comptes_paiement?: ComptesPaiementConfig | null;
};

function Boutique() {
  const { slug } = Route.useParams();
  const { t } = useI18n();
  const [resto, setResto] = useState<Resto | null | undefined>(undefined);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [plats, setPlats] = useState<Plat[]>([]);
  const [categorieActive, setCategorieActive] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const [panier, setPanier] = useState<Record<string, number>>({});
  const [panierVisible, setPanierVisible] = useState(false);
  const [maintenant, setMaintenant] = useState<Date>(() => new Date());
  const [type, setType] = useState<"retrait" | "livraison">("retrait");
  const [nomClient, setNomClient] = useState("");
  const [tel, setTel] = useState("");
  const [adresse, setAdresse] = useState("");
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<ModePaiement>("especes");
  const [refPaiement, setRefPaiement] = useState("");
  const [telPaiement, setTelPaiement] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const envoiEnCoursRef = useRef(false);
  const panierFormRef = useRef<HTMLFormElement | null>(null);
  const [confirmee, setConfirmee] = useState<number | null>(null);
  const [suivi, setSuivi] = useState<{
    id: string;
    jeton: string;
    numero: number;
    statut: StatutCommande;
    type: string;
  } | null>(null);
  const [platApercu, setPlatApercu] = useState<Plat | null>(null);

  useEffect(() => {
    if (!suivi?.id || !suivi?.jeton) return;
    const id = suivi.id;
    const jeton = suivi.jeton;
    const charger = async () => {
      const { data: l } = await supabase.rpc("suivi_commandes", { _suivis: [{ id, jeton }] });
      const data = l?.[0];
      if (data)
        setSuivi((s) => (s && s.id === id ? { ...s, statut: data.statut as StatutCommande } : s));
    };
    const channel = supabase
      .channel(`suivi-boutique-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "commandes", filter: `id=eq.${id}` },
        (payload) => {
          const st = (payload.new as { statut: StatutCommande }).statut;
          setSuivi((s) => (s ? { ...s, statut: st } : s));
        },
      )
      .subscribe();
    const t = window.setInterval(charger, 15000);
    return () => {
      window.clearInterval(t);
      void supabase.removeChannel(channel);
    };
  }, [suivi?.id, suivi?.jeton]);

  useEffect(() => {
    const timer = window.setInterval(() => setMaintenant(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const el = panierFormRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        setPanierVisible(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.12 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [resto]);

  useEffect(() => {
    void (async () => {
      const { data: r } = await supabase
        .from("restaurants")
        .select(
          "id, nom, description, logo_url, photo_url, horaires, horaires_auto, heure_ouverture, heure_fermeture, jours_fermes, fidelite_active, adresse, telephone, statut_abonnement, boutique_active, livraison_active, frais_livraison_fdj, comptes_paiement",
        )
        .eq("slug", slug)
        .maybeSingle();
      setResto((r as Resto) ?? null);
      if (!r) return;
      const [{ data: c }, { data: p }] = await Promise.all([
        supabase.from("categories").select("*").eq("restaurant_id", r.id).order("ordre"),
        supabase.from("plats").select("*").eq("restaurant_id", r.id).order("ordre"),
      ]);
      setCategories((c as Categorie[]) ?? []);
      setPlats((p as Plat[]) ?? []);
    })();
  }, [slug]);

  const lignes = useMemo(
    () => plats.filter((p) => panier[p.id]).map((p) => ({ plat: p, q: panier[p.id] ?? 0 })),
    [plats, panier],
  );
  const nbArticles = useMemo(() => lignes.reduce((n, l) => n + l.q, 0), [lignes]);
  const modesActifs = useMemo(
    () => modesPaiementActifs(resto?.comptes_paiement, resto?.telephone),
    [resto?.comptes_paiement, resto?.telephone],
  );

  useEffect(() => {
    if (!modesActifs.some((m) => m.mode === mode)) {
      setMode(modesActifs[0]?.mode ?? "especes");
    }
  }, [modesActifs, mode]);

  const compteActif = useMemo(
    () => modesActifs.find((m) => m.mode === mode) ?? null,
    [modesActifs, mode],
  );

  const sousTotal = lignes.reduce((s, l) => s + l.q * l.plat.prix_fdj, 0);
  const frais = type === "livraison" ? (resto?.frais_livraison_fdj ?? 0) : 0;
  const total = sousTotal + frais;
  const etatOuverture = useMemo(
    () => (resto ? estRestaurantOuvert(resto, maintenant) : null),
    [resto, maintenant],
  );
  const ferme = resto ? !(etatOuverture?.ouvert ?? true) : false;

  const requeteNorm = recherche.trim().toLowerCase();
  const platsAffiches = useMemo(
    () =>
      plats.filter((p) => {
        if (categorieActive !== null && p.categorie_id !== categorieActive) return false;
        if (!requeteNorm) return true;
        return (
          p.nom.toLowerCase().includes(requeteNorm) ||
          (p.description ?? "").toLowerCase().includes(requeteNorm)
        );
      }),
    [plats, categorieActive, requeteNorm],
  );

  const changer = (id: string, d: number) => {
    const plat = plats.find((item) => item.id === id);
    if (d > 0 && plat) {
      if (!plat.disponible || plat.stock_portions === 0) {
        toast.error(`« ${plat.nom} » est épuisé.`);
        return;
      }
      const stock = plat.stock_portions ?? null;
      if (stock !== null && (panier[id] ?? 0) + d > stock) {
        toast.error(`Plus que ${stock} portion(s) disponible(s) pour ${plat.nom}.`);
        return;
      }
    }
    setPanier((p) => {
      const q = Math.max(0, (p[id] ?? 0) + d);
      const n = { ...p };
      if (q) n[id] = q;
      else delete n[id];
      return n;
    });
  };

  async function copierCompte(numero: string) {
    if (!numero) return;
    try {
      await navigator.clipboard.writeText(numero);
      toast.success("Numéro / compte copié !");
    } catch {
      toast.error("Impossible de copier le numéro.");
    }
  }

  async function commander(e: React.FormEvent) {
    e.preventDefault();
    if (envoiEnCoursRef.current) return;
    if (!resto || lignes.length === 0) return;
    const t = tel.replace(/\s+/g, "");
    if (!/^\+?\d{8,12}$/.test(t)) {
      toast.error("Numéro de téléphone invalide.");
      return;
    }
    if (type === "livraison" && adresse.trim().length < 4) {
      toast.error("Indiquez votre adresse de livraison.");
      return;
    }
    const estNumerique = estModePaiementNumerique(mode);
    const ref = refPaiement.trim().toUpperCase();
    const telP = telPaiement.replace(/\s+/g, "");
    if (estNumerique && (ref.length < 4 || !/^\+?\d{8,12}$/.test(telP))) {
      toast.error(
        `Indiquez le code de transaction ${LIBELLE_PAIEMENT[mode]} et votre numéro de téléphone.`,
      );
      return;
    }
    envoiEnCoursRef.current = true;
    setEnvoi(true);
    try {
      const nouvelId = crypto.randomUUID();
      const jeton = genererJetonSuivi();
      const { error: e0 } = await supabase.from("commandes").insert({
        id: nouvelId,
        restaurant_id: resto.id,
        numero_table: 0,
        type_commande: type,
        nom_client: nomClient.trim() || null,
        telephone_client: t,
        adresse_livraison: type === "livraison" ? adresse.trim() : null,
        total_fdj: total,
        mode_paiement: mode,
        statut_paiement: "en_attente",
        reference_paiement: estNumerique ? ref : null,
        telephone_paiement: estNumerique ? telP : null,
        statut: "nouvelle",
        note: note.trim() || null,
        jeton_suivi: jeton,
      });
      if (e0) throw e0;
      const { error: e2 } = await supabase.from("lignes_commande").insert(
        lignes.map((l) => ({
          commande_id: nouvelId,
          restaurant_id: resto.id,
          plat_id: l.plat.id,
          nom_plat: l.plat.nom,
          quantite: l.q,
          prix_unitaire_fdj: l.plat.prix_fdj,
          jeton_suivi: jeton,
        })),
      );
      if (e2) throw e2;
      const { data: lues, error } = await supabase.rpc("suivi_commandes", {
        _suivis: [{ id: nouvelId, jeton }],
      });
      const c = lues?.[0];
      if (error || !c) throw error ?? new Error("Commande non créée");
      setConfirmee(c.numero);
      setSuivi({ id: c.id, jeton, numero: c.numero, statut: c.statut as StatutCommande, type });
      setPanier({});
      setNote("");
      setRefPaiement("");
      setTelPaiement("");
    } catch (err) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: string }).message)
          : "";
      toast.error(msg || "La commande n'a pas pu être envoyée.");
    } finally {
      envoiEnCoursRef.current = false;
      setEnvoi(false);
    }
  }

  if (resto === undefined)
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-4">
        <Skeleton className="h-48 rounded-3xl" />
        <Skeleton className="h-64 rounded-3xl" />
      </div>
    );
  if (resto === null)
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h1 className="font-display text-2xl font-bold">Boutique introuvable</h1>
        <Link to="/" className="mt-4 inline-block text-primary underline">
          Retour à l'accueil
        </Link>
      </div>
    );

  const urlWhatsAppResto = resto.telephone
    ? lienWhatsAppClient(resto.telephone, `Bonjour ${resto.nom}, je souhaite passer commande.`)
    : null;

  return (
    <div className="min-h-screen bg-background pb-32 transition-colors duration-200">
      <header className="relative bg-card pb-5 shadow-sm transition-colors duration-200">
        <div className="relative h-44 w-full overflow-hidden bg-sidebar md:h-60">
          {resto.photo_url ? (
            <img src={resto.photo_url} alt="" className="size-full object-cover" />
          ) : (
            <div className="texture-grain size-full bg-sidebar" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/15 to-black/50" />
          <div className="absolute inset-x-0 top-0 mx-auto flex max-w-5xl items-center justify-end gap-2 px-4 pt-4">
            <LanguageSwitcher variant="dark" />
            <ThemeToggle variant="dark" labelLight={t.menu.lightMode} labelDark={t.menu.darkMode} />
            <InstallAppButton />
          </div>
        </div>
        <div className="relative mx-auto -mt-10 flex max-w-5xl items-end gap-3.5 px-4">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-card bg-primary text-primary-foreground shadow-md sm:size-24">
            {resto.logo_url ? (
              <img src={resto.logo_url} alt={resto.nom} className="size-full object-cover" />
            ) : (
              <Store className="size-9 sm:size-10" />
            )}
          </div>
          <div className="min-w-0 pb-1">
            <h1 className="truncate font-display text-2xl font-extrabold text-foreground sm:text-3xl">
              {resto.nom}
            </h1>
          </div>
        </div>
        <div className="mx-auto max-w-5xl space-y-2.5 px-4 pt-3 text-sm text-muted-foreground">
          {resto.description ? <p className="text-foreground">{resto.description}</p> : null}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
                ferme
                  ? "border-destructive/35 bg-destructive/10 text-destructive"
                  : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
              )}
            >
              <span
                className={cn("size-2 rounded-full", ferme ? "bg-destructive" : "bg-emerald-500")}
                aria-hidden="true"
              />
              {ferme ? t.menu.closedNow : t.menu.openNow}
              {etatOuverture?.resumeHoraires ? (
                <span className="font-normal opacity-80">· {etatOuverture.resumeHoraires}</span>
              ) : null}
            </span>

            {resto.fidelite_active ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                <Gift className="size-3.5" aria-hidden="true" />
                {t.menu.loyaltyActive}
              </span>
            ) : null}

            {resto.livraison_active ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-foreground">
                <Bike className="size-3.5 text-primary" aria-hidden="true" />
                {t.menu.deliveryLabel} {formatFdj(resto.frais_livraison_fdj)}
              </span>
            ) : null}

            {urlWhatsAppResto ? (
              <a
                href={urlWhatsAppResto}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <MessageCircle className="size-3.5" aria-hidden="true" />
                WhatsApp
              </a>
            ) : null}
          </div>

          {resto.adresse || resto.telephone ? (
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
              {resto.adresse ? (
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  {resto.adresse}
                </span>
              ) : null}
              {resto.telephone ? (
                <span className="flex items-center gap-1">
                  <Phone className="size-3.5" aria-hidden="true" />
                  {resto.telephone}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      {ferme ? (
        <div className="mx-auto mt-5 max-w-5xl px-4">
          <p className="flex items-center gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            <Clock className="size-4 shrink-0" aria-hidden="true" />
            {t.menu.closedSuspended}
          </p>
        </div>
      ) : null}

      <main className="mx-auto mt-4 grid max-w-5xl gap-6 px-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <div className="sticky top-0 z-20 -mx-4 space-y-2.5 border-b border-border/40 bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/85 lg:mx-0 lg:px-0">
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                placeholder={t.menu.searchPlaceholder}
                aria-label={t.menu.searchPlaceholder}
                className="h-11 rounded-2xl border-border/80 bg-card pe-10 ps-10 text-sm shadow-sm focus-visible:ring-primary/40"
              />
              {recherche ? (
                <button
                  type="button"
                  onClick={() => setRecherche("")}
                  aria-label={t.menu.clearSearch}
                  className="absolute end-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <nav
              aria-label="Catégories"
              className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-none"
            >
              <button
                type="button"
                onClick={() => setCategorieActive(null)}
                className={cn(
                  "min-h-[40px] shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.97]",
                  categorieActive === null
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "border-border/80 bg-card text-foreground hover:bg-secondary",
                )}
              >
                {t.menu.allCategories}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategorieActive(cat.id)}
                  className={cn(
                    "min-h-[40px] shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.97]",
                    categorieActive === cat.id
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-border/80 bg-card text-foreground hover:bg-secondary",
                  )}
                >
                  {cat.nom}
                </button>
              ))}
            </nav>
          </div>

          <section className="grid grid-cols-2 gap-3 pt-1 sm:gap-4 md:grid-cols-3">
            {platsAffiches.length === 0 ? (
              <div className="col-span-2 rounded-2xl border border-dashed bg-card/60 px-4 py-12 text-center md:col-span-3">
                <p className="text-sm text-muted-foreground">
                  {requeteNorm ? t.menu.noSearchResults : t.menu.noDishInCategory}
                </p>
                {requeteNorm ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-3 rounded-full"
                    onClick={() => {
                      setRecherche("");
                      setCategorieActive(null);
                    }}
                  >
                    {t.menu.clearSearch}
                  </Button>
                ) : null}
              </div>
            ) : (
              platsAffiches.map((p) => {
                const qte = panier[p.id] ?? 0;
                const stock = p.stock_portions ?? null;
                const stockAtteint = stock !== null && qte >= stock;
                return (
                  <CartePlatMenu
                    key={p.id}
                    plat={p}
                    ferme={ferme}
                    quantite={qte}
                    stockAtteint={stockAtteint}
                    onApercu={(plat) => setPlatApercu(plat)}
                    onAjouter={(plat) => changer(plat.id, 1)}
                    onDecrementer={(plat) => changer(plat.id, -1)}
                    labels={{
                      inStock: t.menu.inStock,
                      lowStock: t.menu.lowStock,
                      soldOut: t.common.soldOut,
                      optionsAvailable: t.menu.optionsAvailable,
                      add: t.common.add,
                    }}
                  />
                );
              })
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          {confirmee ? (
            <div className="mb-4 rounded-3xl border bg-card p-5 text-center shadow-sm">
              <CheckCircle2 className="mx-auto size-10 text-primary" />
              <p className="mt-2 font-display text-lg font-bold">Commande #{confirmee} envoyée !</p>
              <p className="text-sm text-muted-foreground">
                Le restaurant vous contactera par téléphone si besoin.
              </p>
              {suivi ? <EtapesSuivi statut={suivi.statut} type={suivi.type} /> : null}
              {resto.telephone ? (
                <a
                  href={lienWhatsApp(
                    resto.telephone,
                    `Bonjour ${resto.nom}, je viens de passer la commande #${confirmee}${suivi?.type === "livraison" ? " en livraison" : " à retirer"}.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-primary px-3 py-2 text-sm font-semibold text-primary"
                >
                  <MessageCircle className="size-4" /> Contacter sur WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}
          <form
            ref={panierFormRef}
            id="panier"
            onSubmit={commander}
            className="space-y-4 rounded-3xl border bg-card p-5 shadow-sm"
          >
            <p className="flex items-center gap-2 font-display text-lg font-bold">
              <ShoppingBag className="size-5" /> {t.menu.myCart}
            </p>
            {lignes.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ajoutez des plats pour commander.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {lignes.map((l) => (
                  <li key={l.plat.id} className="flex justify-between gap-2">
                    <span>
                      {l.q} × {l.plat.nom}
                    </span>
                    <span>{formatFdj(l.q * l.plat.prix_fdj)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="grid grid-cols-2 gap-2">
              {(["retrait", "livraison"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={t === "livraison" && !resto.livraison_active}
                  onClick={() => setType(t)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-xl border p-2 text-sm font-medium disabled:opacity-40",
                    type === t
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background",
                  )}
                >
                  {t === "retrait" ? <Store className="size-4" /> : <Bike className="size-4" />}
                  {t === "retrait" ? "Retrait" : "Livraison"}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label>Nom</Label>
              <Input value={nomClient} onChange={(e) => setNomClient(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Téléphone *</Label>
              <Input
                value={tel}
                onChange={(e) => setTel(e.target.value)}
                inputMode="tel"
                required
                placeholder="77 12 34 56"
              />
            </div>
            {type === "livraison" ? (
              <div className="space-y-1.5">
                <Label>Adresse de livraison *</Label>
                <Textarea
                  value={adresse}
                  onChange={(e) => setAdresse(e.target.value)}
                  rows={2}
                  required
                />
              </div>
            ) : null}
            <div className="space-y-2">
              <Label>Paiement</Label>
              <select
                className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                value={mode}
                onChange={(e) => setMode(e.target.value as ModePaiement)}
              >
                {modesActifs.map((m) => (
                  <option key={m.mode} value={m.mode}>
                    {LIBELLE_PAIEMENT[m.mode]}
                    {m.mode === "especes"
                      ? ` ${type === "livraison" ? "à la livraison" : "au retrait"}`
                      : ""}
                  </option>
                ))}
              </select>

              {estModePaiementNumerique(mode) ? (
                <div className="space-y-2.5 rounded-2xl border border-primary/40 bg-primary/5 p-3">
                  <p className="text-xs font-semibold text-foreground">
                    Payer avec {LIBELLE_PAIEMENT[mode]}
                  </p>
                  {compteActif?.numero ? (
                    <div className="flex items-center justify-between gap-2 rounded-xl border bg-background px-2.5 py-2">
                      <div className="min-w-0">
                        <p className="text-[11px] text-muted-foreground">
                          {mode === "cacpay" || mode === "eab" || mode === "bcipay"
                            ? "Compte / N° marchand"
                            : "Numéro du restaurant"}
                        </p>
                        <p className="truncate font-mono text-xs font-bold">{compteActif.numero}</p>
                        {compteActif.titulaire ? (
                          <p className="truncate text-[11px] text-muted-foreground">
                            Titulaire :{" "}
                            <span className="font-medium text-foreground">
                              {compteActif.titulaire}
                            </span>
                          </p>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 px-2.5 text-xs"
                        onClick={() => void copierCompte(compteActif.numero)}
                      >
                        <Copy className="size-3.5" />
                        Copier
                      </Button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Numéro / compte du restaurant non renseigné — contactez le restaurant.
                    </p>
                  )}
                  <Input
                    value={telPaiement}
                    onChange={(e) => setTelPaiement(e.target.value)}
                    placeholder={`Votre numéro ${LIBELLE_PAIEMENT[mode]} (ex. 77 12 34 56)`}
                    inputMode="tel"
                    required
                  />
                  <Input
                    value={refPaiement}
                    onChange={(e) => setRefPaiement(e.target.value)}
                    placeholder="Code / référence de transaction *"
                    className="uppercase"
                    required
                  />
                </div>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <Label>Note</Label>
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Sans piment, etc."
              />
            </div>
            <div className="space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between">
                <span>Sous-total</span>
                <span>{formatFdj(sousTotal)}</span>
              </div>
              {type === "livraison" ? (
                <div className="flex justify-between">
                  <span>Livraison</span>
                  <span>{formatFdj(frais)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-base font-bold">
                <span>Total</span>
                <span>{formatFdj(total)}</span>
              </div>
            </div>
            <Button
              type="submit"
              className="w-full"
              disabled={envoi || ferme || lignes.length === 0}
            >
              {envoi ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Envoi en cours…
                </>
              ) : (
                "Confirmer la commande"
              )}
            </Button>
          </form>
        </aside>
      </main>

      {nbArticles > 0 && !panierVisible ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_rgba(0,0,0,0.12)] backdrop-blur lg:hidden">
          <button
            type="button"
            className="flex h-14 w-full items-center justify-between gap-3 rounded-2xl bg-primary px-4 text-primary-foreground shadow-md transition-all duration-200 hover:bg-primary/95 active:scale-[0.98]"
            onClick={() =>
              document
                .getElementById("panier")
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          >
            <span className="inline-flex min-w-0 items-center gap-2.5">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-foreground/20 text-xs font-extrabold tabular-nums">
                {nbArticles}
              </span>
              <span className="truncate text-sm font-bold">{t.menu.myCart}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2.5">
              <span className="font-display text-sm font-extrabold tabular-nums">
                {formatFdj(total)}
              </span>
              <span className="rounded-xl bg-primary-foreground/15 px-3 py-1.5 text-xs font-bold">
                {t.menu.viewCart}
              </span>
            </span>
          </button>
        </div>
      ) : null}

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
                    disabled={ferme || !platApercu.disponible || platApercu.stock_portions === 0}
                    onClick={() => {
                      changer(platApercu.id, 1);
                      toast.success(`${platApercu.nom} ajouté au panier`);
                      setPlatApercu(null);
                    }}
                  >
                    <Plus className="size-4" />{" "}
                    {!platApercu.disponible || platApercu.stock_portions === 0
                      ? t.common.soldOut
                      : t.common.add}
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

function lienWhatsApp(tel: string, message: string) {
  let n = tel.replace(/\D/g, "");
  if (n.length === 8) n = `253${n}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(message)}`;
}

function EtapesSuivi({ statut, type }: { statut: StatutCommande; type: string }) {
  if (statut === "annulee")
    return (
      <p className="mt-3 rounded-xl bg-destructive/10 p-2 text-sm font-semibold text-destructive">
        Commande annulée par le restaurant.
      </p>
    );
  const etapes = ["Reçue", "En préparation", type === "livraison" ? "En route" : "Prête à retirer"];
  const index = statut === "nouvelle" ? 0 : statut === "en_preparation" ? 1 : 2;
  return (
    <ol className="mt-4 grid grid-cols-3 gap-1 text-xs">
      {etapes.map((e, i) => (
        <li
          key={e}
          className={cn(
            "rounded-lg px-1 py-2 font-medium",
            i <= index
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-muted-foreground",
          )}
        >
          {e}
        </li>
      ))}
    </ol>
  );
}
