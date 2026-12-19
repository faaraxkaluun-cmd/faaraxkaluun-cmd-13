import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Bike,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  Store,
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
import { PhotoPlatFlottante, resoudreImagePlat } from "@/components/PhotoPlatFlottante";
import { cn } from "@/lib/utils";
import {
  estModePaiementNumerique,
  formatFdj,
  genererJetonSuivi,
  LIBELLE_PAIEMENT,
  modesPaiementActifs,
  type Categorie,
  type ComptesPaiementConfig,
  type ModePaiement,
  type Plat,
  type StatutCommande,
} from "@/lib/menu";
import { InstallAppButton } from "@/components/InstallAppButton";
import { OG_IMAGE_META, OG_IMAGE_URL, SITE_NAME, urlCanonique } from "@/lib/seo";

export const Route = createFileRoute("/restaurant/$slug")({
  head: ({ params }) => {
    const canonical = urlCanonique(`/restaurant/${encodeURIComponent(params.slug)}`);
    const titre = "Boutique en ligne — commande à emporter ou en livraison | Dalbo QR";
    const description =
      "Consultez la carte du restaurant et commandez en ligne, à emporter ou en livraison. Prix en FDJ.";
    return {
      meta: [
        { title: titre },
        { name: "description", content: description },
        { property: "og:title", content: "Boutique en ligne du restaurant — Dalbo QR" },
        {
          property: "og:description",
          content: "Commandez en ligne : retrait au restaurant ou livraison.",
        },
        { property: "og:site_name", content: SITE_NAME },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        ...OG_IMAGE_META,
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: "Boutique en ligne du restaurant — Dalbo QR" },
        {
          name: "twitter:description",
          content: "Commandez en ligne : retrait au restaurant ou livraison.",
        },
        { name: "twitter:image", content: OG_IMAGE_URL },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: Boutique,
});

type Resto = {
  id: string;
  nom: string;
  description: string | null;
  logo_url: string | null;
  photo_url: string | null;
  horaires: string | null;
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
  const [resto, setResto] = useState<Resto | null | undefined>(undefined);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [plats, setPlats] = useState<Plat[]>([]);
  const [panier, setPanier] = useState<Record<string, number>>({});
  const [type, setType] = useState<"retrait" | "livraison">("retrait");
  const [nomClient, setNomClient] = useState("");
  const [tel, setTel] = useState("");
  const [adresse, setAdresse] = useState("");
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<ModePaiement>("especes");
  const [refPaiement, setRefPaiement] = useState("");
  const [telPaiement, setTelPaiement] = useState("");
  const [envoi, setEnvoi] = useState(false);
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
    void (async () => {
      const { data: r } = await supabase
        .from("restaurants")
        .select(
          "id, nom, description, logo_url, photo_url, horaires, adresse, telephone, statut_abonnement, boutique_active, livraison_active, frais_livraison_fdj, comptes_paiement",
        )
        .eq("slug", slug)
        .maybeSingle();
      setResto((r as Resto) ?? null);
      if (!r) return;
      const [{ data: c }, { data: p }] = await Promise.all([
        supabase.from("categories").select("*").eq("restaurant_id", r.id).order("ordre"),
        supabase
          .from("plats")
          .select("*")
          .eq("restaurant_id", r.id)
          .eq("disponible", true)
          .order("ordre"),
      ]);
      setCategories((c as Categorie[]) ?? []);
      setPlats((p as Plat[]) ?? []);
    })();
  }, [slug]);

  const lignes = useMemo(
    () => plats.filter((p) => panier[p.id]).map((p) => ({ plat: p, q: panier[p.id] ?? 0 })),
    [plats, panier],
  );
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
  const ferme =
    !!resto && (!resto.boutique_active || ["suspendu", "expire"].includes(resto.statut_abonnement));

  const changer = (id: string, d: number) =>
    setPanier((p) => {
      const q = Math.max(0, (p[id] ?? 0) + d);
      const n = { ...p };
      if (q) n[id] = q;
      else delete n[id];
      return n;
    });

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

  return (
    <div className="min-h-screen bg-background pb-28">
      <header className="relative">
        <div className="h-44 w-full bg-secondary md:h-60">
          {resto.photo_url ? (
            <img src={resto.photo_url} alt="" className="size-full object-cover" />
          ) : null}
        </div>
        <div className="mx-auto -mt-12 flex max-w-5xl items-end gap-4 px-4">
          <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-background bg-primary text-primary-foreground">
            {resto.logo_url ? (
              <img src={resto.logo_url} alt={resto.nom} className="size-full object-cover" />
            ) : (
              <Store className="size-10" />
            )}
          </div>
          <div className="pb-1">
            <h1 className="font-display text-3xl font-extrabold">{resto.nom}</h1>
          </div>
          <div className="ml-auto pb-2">
            <InstallAppButton />
          </div>
        </div>
        <div className="mx-auto max-w-5xl space-y-2 px-4 pt-3 text-sm text-muted-foreground">
          {resto.description ? <p className="text-foreground">{resto.description}</p> : null}
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {resto.horaires ? (
              <span className="flex items-center gap-1">
                <Clock className="size-4" />
                {resto.horaires}
              </span>
            ) : null}
            {resto.adresse ? (
              <span className="flex items-center gap-1">
                <MapPin className="size-4" />
                {resto.adresse}
              </span>
            ) : null}
            {resto.telephone ? (
              <span className="flex items-center gap-1">
                <Phone className="size-4" />
                {resto.telephone}
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {resto.livraison_active ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground">
                <Bike className="size-3.5" />
                Livraison estimée : 30 à 45 min
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-medium text-foreground">
              <Store className="size-3.5" />
              Retrait : environ 20 min
            </span>
            {resto.telephone ? (
              <a
                href={lienWhatsApp(
                  resto.telephone,
                  `Bonjour ${resto.nom}, je souhaite passer commande.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-primary px-3 py-1 text-xs font-semibold text-primary"
              >
                <MessageCircle className="size-3.5" />
                WhatsApp
              </a>
            ) : null}
          </div>
        </div>
      </header>

      {ferme ? (
        <p className="mx-auto mt-6 max-w-5xl rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          Cette boutique ne prend pas de commandes en ligne pour le moment.
        </p>
      ) : null}

      <main className="mx-auto mt-6 grid max-w-5xl gap-6 px-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          {categories.map((cat) => {
            const liste = plats.filter((p) => p.categorie_id === cat.id);
            if (!liste.length) return null;
            return (
              <section key={cat.id}>
                <h2 className="mb-6 font-display text-xl font-bold">{cat.nom}</h2>
                <div className="grid gap-7 pt-3 sm:grid-cols-2">
                  {liste.map((p) => (
                    <article
                      key={p.id}
                      className="group flex flex-col rounded-3xl border bg-card pb-4 shadow-sm transition-shadow duration-300 hover:shadow-lg"
                    >
                      <PhotoPlatFlottante
                        src={p.image_url}
                        alt={p.nom}
                        onClick={() => setPlatApercu(p)}
                      />
                      <div className="flex flex-1 flex-col px-4 pt-3">
                        <p className="font-bold leading-snug">{p.nom}</p>
                        {p.description ? (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {p.description}
                          </p>
                        ) : null}
                        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
                          <span className="font-display text-lg font-bold tabular-nums text-primary">
                            {formatFdj(p.prix_fdj)}
                          </span>
                          {panier[p.id] ? (
                            <div className="flex items-center gap-2">
                              <Button
                                size="icon"
                                variant="outline"
                                className="size-8 rounded-full"
                                onClick={() => changer(p.id, -1)}
                                aria-label={`Retirer un ${p.nom}`}
                              >
                                <Minus className="size-4" />
                              </Button>
                              <span className="w-5 text-center font-semibold tabular-nums">
                                {panier[p.id]}
                              </span>
                              <Button
                                size="icon"
                                className="size-8 rounded-full"
                                onClick={() => changer(p.id, 1)}
                                aria-label={`Ajouter un ${p.nom}`}
                              >
                                <Plus className="size-4" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              className="rounded-full"
                              disabled={ferme}
                              onClick={() => changer(p.id, 1)}
                            >
                              Commander
                            </Button>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <aside className="lg:sticky lg:top-4 lg:self-start">
          {confirmee ? (
            <div className="mb-4 rounded-3xl border bg-card p-5 text-center">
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
            id="panier"
            onSubmit={commander}
            className="space-y-4 rounded-3xl border bg-card p-5"
          >
            <p className="flex items-center gap-2 font-display text-lg font-bold">
              <ShoppingBag className="size-5" /> Votre panier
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
              {envoi ? "Envoi…" : "Confirmer la commande"}
            </Button>
          </form>
        </aside>
      </main>

      {lignes.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          <Button
            type="button"
            className="flex h-14 w-full items-center justify-between rounded-2xl px-5 text-base"
            onClick={() =>
              document
                .getElementById("panier")
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="size-5" />
              Voir mon panier ({lignes.reduce((n, l) => n + l.q, 0)})
            </span>
            <span className="font-bold">{formatFdj(total)}</span>
          </Button>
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
                    disabled={ferme}
                    onClick={() => {
                      changer(platApercu.id, 1);
                      toast.success(`${platApercu.nom} ajouté au panier`);
                      setPlatApercu(null);
                    }}
                  >
                    <Plus className="size-4" /> Commander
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
