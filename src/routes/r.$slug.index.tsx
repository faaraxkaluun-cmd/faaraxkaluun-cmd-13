import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Minus,
  Plus,
  QrCode,
  Utensils,
  Banknote,
  Smartphone,
  Wallet,
  Landmark,
  CheckCircle2,
  ChefHat,
  Copy,
  Check,
  Loader2,
  Printer,
  BellRing,
  Receipt,
  Clock,
  Gift,
  MessageCircle,
  Search,
  Tag,
  X,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import type { Json, Tables } from "@/integrations/supabase/types";
import { chargerMetaRestaurant, construireHeadRestaurant } from "@/lib/seo-restaurant";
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
import { CartePlatMenu } from "@/components/CartePlatMenu";
import { resoudreImagePlat } from "@/components/PhotoPlatFlottante";
import { TicketImpression } from "@/components/TicketImpression";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  calculerRemiseFdj,
  cleOptionsChoisies,
  estModePaiementNumerique,
  estRestaurantOuvert,
  formatFdj,
  genererJetonSuivi,
  LIBELLE_PAIEMENT,
  LIBELLE_STATUT_PAIEMENT,
  lienWhatsAppClient,
  modesPaiementActifs,
  normaliserOptionsConfig,
  normaliserTelephoneClient,
  resumeOptionsChoisies,
  SOUS_TITRE_PAIEMENT,
  supplementOptionsFdj,
  type Categorie,
  type Commande,
  type ComptesPaiementConfig,
  type EtatFideliteClient,
  type GroupeOptionPlat,
  type LigneCommande,
  type ModePaiement,
  type OptionChoisie,
  type Plat,
  type ResultatValidationPromo,
  type StatutCommande,
  type TypeAppelServeur,
  type TypeRemise,
} from "@/lib/menu";

import { dateCourte, jourLocal, offreValide } from "@/lib/offres";
import { InstallAppButton } from "@/components/InstallAppButton";

const CLE_SUIVIS = "qr_client_commandes_v2";
const CLE_DETAILS = "qr_client_details_v1";

type SuiviJeton = { id: string; jeton: string };
type DetailCommandeLocal = { lignes: LigneCommande[]; note: string | null };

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

function lireDetailsLocaux(): Record<string, DetailCommandeLocal> {
  if (typeof window === "undefined") return {};
  try {
    const brut = JSON.parse(window.localStorage.getItem(CLE_DETAILS) ?? "{}") as unknown;
    return brut && typeof brut === "object" ? (brut as Record<string, DetailCommandeLocal>) : {};
  } catch {
    return {};
  }
}

function enregistrerDetailLocal(id: string, detail: DetailCommandeLocal) {
  if (typeof window === "undefined") return;
  try {
    const actuel = lireDetailsLocaux();
    const entrees = Object.entries({ [id]: detail, ...actuel }).slice(0, 15);
    window.localStorage.setItem(CLE_DETAILS, JSON.stringify(Object.fromEntries(entrees)));
  } catch {
    /* quota */
  }
}

export const Route = createFileRoute("/r/$slug/")({
  validateSearch: (s: Record<string, unknown>) => ({
    table: s["table"] ? Number(s["table"]) || undefined : undefined,
  }),
  loader: ({ params }) => chargerMetaRestaurant(params.slug),
  head: ({ params, loaderData }) =>
    construireHeadRestaurant({
      slug: params.slug,
      chemin: `/r/${encodeURIComponent(params.slug)}`,
      meta: loaderData,
      variante: "menu",
    }),
  component: VueClient,
});

function iconePourMode(mode: ModePaiement) {
  if (mode === "especes") return Banknote;
  if (mode === "waafi") return Wallet;
  if (mode === "cacpay" || mode === "eab" || mode === "bcipay") return Landmark;
  return Smartphone;
}

type LignePanier = {
  cle: string;
  plat: Plat;
  quantite: number;
  options: OptionChoisie[];
  prixUnitaireFdj: number;
};

function VueClient() {
  const { slug } = Route.useParams();
  const { table: tableQr } = Route.useSearch();
  const { t } = useI18n();
  const [resto, setResto] = useState<
    | {
        id: string;
        nom: string;
        adresse: string | null;
        telephone: string | null;
        logo_url: string | null;
        statut_abonnement: string;
        boutique_active: boolean;
        horaires: string | null;
        horaires_auto: boolean;
        heure_ouverture: string | null;
        heure_fermeture: string | null;
        jours_fermes: number[] | null;
        fidelite_active?: boolean;
        fidelite_seuil_commandes?: number;
        fidelite_type_remise?: string;
        fidelite_valeur_remise?: number;
        comptes_paiement?: ComptesPaiementConfig | null;
      }
    | null
    | undefined
  >(undefined);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [plats, setPlats] = useState<Plat[]>([]);
  const [chargement, setChargement] = useState(true);
  const [categorieActive, setCategorieActive] = useState<string | null>(null);
  const [recherche, setRecherche] = useState("");
  const [table, setTable] = useState<number | null>(tableQr ?? null);
  const [panier, setPanier] = useState<LignePanier[]>([]);
  const [panierOuvert, setPanierOuvert] = useState(false);
  const [mode, setMode] = useState<ModePaiement>("dmoney");
  const [note, setNote] = useState("");
  const [refPaiement, setRefPaiement] = useState("");
  const [telPaiement, setTelPaiement] = useState("");
  const [codePromoSaisi, setCodePromoSaisi] = useState("");
  const [promoApplique, setPromoApplique] = useState<ResultatValidationPromo | null>(null);
  const [validationPromoEnCours, setValidationPromoEnCours] = useState(false);
  const [telClient, setTelClient] = useState("");
  const [etatFidelite, setEtatFidelite] = useState<EtatFideliteClient | null>(null);
  const [rechercheFideliteEnCours, setRechercheFideliteEnCours] = useState(false);
  const [utiliserFidelite, setUtiliserFidelite] = useState(false);
  const [envoi, setEnvoi] = useState(false);
  const envoiEnCoursRef = useRef(false);
  const [confirmee, setConfirmee] = useState<{
    commande: Commande;
    lignes: LigneCommande[];
  } | null>(null);
  const [suivis, setSuivis] = useState<Commande[]>([]);
  const [detailsLocaux, setDetailsLocaux] = useState<Record<string, DetailCommandeLocal>>({});
  const [offres, setOffres] = useState<Tables<"offres">[]>([]);
  const [platApercu, setPlatApercu] = useState<Plat | null>(null);
  const [ticketCible, setTicketCible] = useState<{
    commande: Commande;
    lignes: LigneCommande[];
  } | null>(null);
  const [maintenant, setMaintenant] = useState<Date>(() => new Date());
  const [appelEnCours, setAppelEnCours] = useState<TypeAppelServeur | null>(null);
  const [appelEnAttenteTable, setAppelEnAttenteTable] = useState<TypeAppelServeur | null>(null);
  const [cooldownsAppels, setCooldownsAppels] = useState<Partial<Record<TypeAppelServeur, number>>>(
    {},
  );
  const [horlogeMs, setHorlogeMs] = useState<number>(() => Date.now());

  useEffect(() => {
    setDetailsLocaux(lireDetailsLocaux());
  }, []);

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
    const timer = window.setInterval(() => setMaintenant(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const hasActive = Object.values(cooldownsAppels).some((exp) => exp && exp > Date.now());
    if (!hasActive) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setHorlogeMs(now);
      setCooldownsAppels((actuel) => {
        const restant: Partial<Record<TypeAppelServeur, number>> = {};
        if (actuel.serveur && actuel.serveur > now) restant.serveur = actuel.serveur;
        if (actuel.addition && actuel.addition > now) restant.addition = actuel.addition;
        return restant;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownsAppels]);

  useEffect(() => {
    let actif = true;
    void (async () => {
      const { data: r } = await supabase
        .from("restaurants")
        .select(
          "id, nom, adresse, telephone, logo_url, statut_abonnement, boutique_active, horaires, horaires_auto, heure_ouverture, heure_fermeture, jours_fermes, fidelite_active, fidelite_seuil_commandes, fidelite_type_remise, fidelite_valeur_remise, comptes_paiement",
        )
        .eq("slug", slug)
        .maybeSingle();
      if (!actif) return;
      setResto((r as typeof resto) ?? null);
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
      setChargement(false);
    })();
    return () => {
      actif = false;
    };
  }, [slug]);

  const total = useMemo(
    () => panier.reduce((somme, l) => somme + l.prixUnitaireFdj * l.quantite, 0),
    [panier],
  );
  const nbArticles = useMemo(() => panier.reduce((n, l) => n + l.quantite, 0), [panier]);

  const remisePromoFdj = useMemo(() => {
    if (!promoApplique?.valide || total <= 0) return 0;
    if (promoApplique.type_remise && promoApplique.valeur_remise) {
      return calculerRemiseFdj(total, promoApplique.type_remise, promoApplique.valeur_remise);
    }
    return Math.min(total, Math.max(0, promoApplique.remise_fdj));
  }, [promoApplique, total]);

  const remiseFideliteFdj = useMemo(() => {
    if (
      !resto?.fidelite_active ||
      !utiliserFidelite ||
      (etatFidelite?.recompenses_disponibles ?? 0) <= 0
    ) {
      return 0;
    }
    const baseRestante = Math.max(0, total - remisePromoFdj);
    const typeRemise: TypeRemise =
      resto.fidelite_type_remise === "montant_fixe" ? "montant_fixe" : "pourcentage";
    const valeur = Number(resto.fidelite_valeur_remise ?? 10);
    return calculerRemiseFdj(baseRestante, typeRemise, valeur);
  }, [resto, utiliserFidelite, etatFidelite, total, remisePromoFdj]);

  const remiseFdj = useMemo(
    () => Math.min(total, remisePromoFdj + remiseFideliteFdj),
    [total, remisePromoFdj, remiseFideliteFdj],
  );

  const totalFinal = useMemo(() => Math.max(0, total - remiseFdj), [total, remiseFdj]);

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

  const etatOuverture = useMemo(
    () => (resto ? estRestaurantOuvert(resto, maintenant) : null),
    [resto, maintenant],
  );
  const ferme = resto ? !(etatOuverture?.ouvert ?? true) : false;

  function quantiteDansPanierPourPlat(platId: string): number {
    return panier.filter((l) => l.plat.id === platId).reduce((s, l) => s + l.quantite, 0);
  }

  function peutAjouterPlat(plat: Plat): boolean {
    if (ferme) return false;
    if (!plat.disponible || plat.stock_portions === 0) return false;
    if (plat.stock_portions !== null && plat.stock_portions !== undefined) {
      return quantiteDansPanierPourPlat(plat.id) < plat.stock_portions;
    }
    return true;
  }

  function ajouterLigne(plat: Plat, options: OptionChoisie[] = []): boolean {
    if (ferme) {
      toast.error("Le restaurant est actuellement fermé.");
      return false;
    }
    if (!plat.disponible || plat.stock_portions === 0) {
      toast.error(`« ${plat.nom} » est épuisé.`);
      return false;
    }
    const qteActuelle = quantiteDansPanierPourPlat(plat.id);
    if (
      plat.stock_portions !== null &&
      plat.stock_portions !== undefined &&
      qteActuelle >= plat.stock_portions
    ) {
      toast.error(`Stock maximum atteint (${plat.stock_portions} portion(s) disponible(s)).`);
      return false;
    }
    const cle = `${plat.id}::${cleOptionsChoisies(options)}`;
    const prixUnitaireFdj = plat.prix_fdj + supplementOptionsFdj(options);
    setPanier((actuel) => {
      const existe = actuel.find((l) => l.cle === cle);
      if (existe) {
        return actuel.map((l) => (l.cle === cle ? { ...l, quantite: l.quantite + 1 } : l));
      }
      return [...actuel, { cle, plat, quantite: 1, options, prixUnitaireFdj }];
    });
    return true;
  }

  function modifierQuantite(cle: string, delta: number) {
    if (delta > 0) {
      const ligne = panier.find((l) => l.cle === cle);
      if (ligne) {
        const stock = ligne.plat.stock_portions;
        if (
          stock !== null &&
          stock !== undefined &&
          quantiteDansPanierPourPlat(ligne.plat.id) + delta > stock
        ) {
          toast.error(`Plus que ${stock} portion(s) disponible(s) pour ${ligne.plat.nom}.`);
          return;
        }
      }
    }
    setPanier((actuel) =>
      actuel
        .map((l) => (l.cle === cle ? { ...l, quantite: l.quantite + delta } : l))
        .filter((l) => l.quantite > 0),
    );
  }

  function gererClicAjout(plat: Plat) {
    if (!peutAjouterPlat(plat)) {
      if (ferme) {
        toast.error("Le restaurant est actuellement fermé.");
      } else if (!plat.disponible || plat.stock_portions === 0) {
        toast.error(`« ${plat.nom} » est épuisé.`);
      } else {
        toast.error(`Stock maximum atteint pour « ${plat.nom} ».`);
      }
      return;
    }
    const groupes = normaliserOptionsConfig(plat.options_config);
    if (groupes.length > 0) {
      setPlatApercu(plat);
      return;
    }
    ajouterLigne(plat, []);
  }

  function secondesRestantesCooldown(type: TypeAppelServeur): number {
    const exp = cooldownsAppels[type];
    if (!exp || exp <= horlogeMs) return 0;
    return Math.ceil((exp - horlogeMs) / 1000);
  }

  async function envoyerAppelServeur(type: TypeAppelServeur, tableCible?: number) {
    if (ferme) {
      toast.error("Le restaurant est actuellement fermé.");
      return;
    }
    const numTable = tableCible ?? table;
    if (!numTable) {
      setAppelEnAttenteTable(type);
      return;
    }
    const restant = secondesRestantesCooldown(type);
    if (restant > 0) {
      toast.info(`Merci de patienter ${restant}s avant de renvoyer cette demande.`);
      return;
    }
    if (!resto?.id || appelEnCours) return;
    setAppelEnCours(type);
    const { error } = await supabase.from("appels_serveur").insert({
      restaurant_id: resto.id,
      numero_table: numTable,
      type,
    });
    setAppelEnCours(null);
    if (error) {
      toast.error("Impossible d'envoyer votre demande. Adressez-vous au serveur.");
      return;
    }
    const now = Date.now();
    setHorlogeMs(now);
    setCooldownsAppels((actuel) => ({ ...actuel, [type]: now + 30000 }));
    toast.success(`Le serveur arrive à la table ${numTable}`, {
      description:
        type === "addition" ? "Avec votre addition." : "Votre appel a bien été transmis.",
    });
  }

  async function copierCompteRestaurant(numero: string) {
    if (!numero) return;
    try {
      await navigator.clipboard.writeText(numero);
      toast.success("Numéro / compte copié !");
    } catch {
      toast.error("Impossible de copier le numéro.");
    }
  }

  async function appliquerCodePromo() {
    if (!resto?.id || validationPromoEnCours) return;
    const code = codePromoSaisi.trim().toUpperCase();
    if (!code) {
      toast.error("Saisissez un code promo.");
      return;
    }
    setValidationPromoEnCours(true);
    const { data, error } = await supabase.rpc("valider_code_promo", {
      p_restaurant_id: resto.id,
      p_code: code,
      p_sous_total: total,
    });
    setValidationPromoEnCours(false);
    if (error || !data) {
      toast.error("Impossible de vérifier ce code promo.");
      return;
    }
    const res = data as unknown as ResultatValidationPromo;
    if (!res.valide) {
      setPromoApplique(null);
      toast.error(res.message || "Code promo invalide.");
      return;
    }
    setPromoApplique(res);
    setCodePromoSaisi(res.code ?? code);
    toast.success(res.message || `Code ${code} appliqué !`);
  }

  async function verifierFideliteClient(telBrut: string) {
    if (!resto?.id || !resto.fidelite_active) return;
    const telNorm = normaliserTelephoneClient(telBrut);
    if (telNorm.length < 6) {
      toast.error("Saisissez un numéro de téléphone valide (au moins 6 chiffres).");
      return;
    }
    setRechercheFideliteEnCours(true);
    const { data, error } = await supabase.rpc("consulter_fidelite_client", {
      p_restaurant_id: resto.id,
      p_telephone: telNorm,
    });
    setRechercheFideliteEnCours(false);
    if (error || !data) {
      toast.error("Impossible de consulter votre carte de fidélité.");
      return;
    }
    const etat = data as unknown as EtatFideliteClient;
    setEtatFidelite(etat.active ? etat : null);
    if (etat.active && etat.recompenses_disponibles > 0) {
      toast.success("Récompense fidélité disponible sur ce numéro !");
    }
  }

  useEffect(() => {
    if (!resto?.id || !resto.fidelite_active) return;
    const telNorm = normaliserTelephoneClient(telClient);
    if (telNorm.length < 8) {
      if (telNorm.length < 6) {
        setEtatFidelite(null);
        setUtiliserFidelite(false);
      }
      return;
    }
    const timer = window.setTimeout(() => {
      void (async () => {
        const { data } = await supabase.rpc("consulter_fidelite_client", {
          p_restaurant_id: resto.id,
          p_telephone: telNorm,
        });
        if (data && (data as unknown as EtatFideliteClient).active) {
          setEtatFidelite(data as unknown as EtatFideliteClient);
        }
      })();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [telClient, resto?.id, resto?.fidelite_active]);

  async function envoyerCommande() {
    if (envoiEnCoursRef.current) return;
    if (ferme) {
      toast.error("Le restaurant est actuellement fermé.");
      return;
    }
    if (!table) {
      toast.error("Choisissez d'abord votre numéro de table.");
      return;
    }
    if (panier.length === 0) return;
    const ref = refPaiement.trim().toUpperCase();
    const tel = telPaiement.replace(/\s+/g, "");
    const estNumerique = estModePaiementNumerique(mode);
    if (estNumerique && (ref.length < 4 || !/^\+?\d{8,12}$/.test(tel))) {
      toast.error(
        `Indiquez le code de transaction ${LIBELLE_PAIEMENT[mode]} et votre numéro de téléphone.`,
      );
      return;
    }
    const restaurantId = resto?.id ?? "";
    envoiEnCoursRef.current = true;
    setEnvoi(true);
    try {
      let codePromoFinal: string | null = null;
      let remisePromoFinale = 0;
      if (promoApplique?.valide && promoApplique.code) {
        const { data: checkPromo } = await supabase.rpc("valider_code_promo", {
          p_restaurant_id: restaurantId,
          p_code: promoApplique.code,
          p_sous_total: total,
        });
        const verif = checkPromo as unknown as ResultatValidationPromo | null;
        if (verif?.valide) {
          codePromoFinal = verif.code ?? promoApplique.code;
          remisePromoFinale = verif.remise_fdj;
        } else {
          setPromoApplique(null);
          throw new Error(verif?.message || "Le code promo appliqué n'est plus valide.");
        }
      }

      const telClientNorm = normaliserTelephoneClient(telClient);
      const fideliteActiveUtilisee = Boolean(
        resto?.fidelite_active &&
        telClientNorm.length >= 6 &&
        utiliserFidelite &&
        (etatFidelite?.recompenses_disponibles ?? 0) > 0,
      );
      const remiseFideliteFinale = fideliteActiveUtilisee
        ? calculerRemiseFdj(
            Math.max(0, total - remisePromoFinale),
            resto?.fidelite_type_remise === "montant_fixe" ? "montant_fixe" : "pourcentage",
            Number(resto?.fidelite_valeur_remise ?? 10),
          )
        : 0;
      const remiseTotale = Math.min(total, remisePromoFinale + remiseFideliteFinale);
      const totalCommande = Math.max(0, total - remiseTotale);

      const nouvelId = crypto.randomUUID();
      const jeton = genererJetonSuivi();
      const notePropre = note.trim() ? note.trim() : null;
      const { error: erreurInsert } = await supabase.from("commandes").insert({
        id: nouvelId,
        restaurant_id: restaurantId,
        numero_table: table,
        total_fdj: totalCommande,
        mode_paiement: mode,
        statut_paiement: "en_attente",
        reference_paiement: estNumerique ? ref : null,
        telephone_paiement: estNumerique ? tel : null,
        telephone_client: telClientNorm.length >= 6 ? telClientNorm : null,
        code_promo_utilise: codePromoFinal,
        remise_fdj: remiseTotale,
        fidelite_utilisee: fideliteActiveUtilisee,
        statut: "nouvelle",
        note: notePropre,
        jeton_suivi: jeton,
      });
      if (erreurInsert) throw erreurInsert;

      const lignesAInserer = panier.map((l) => ({
        commande_id: nouvelId,
        restaurant_id: restaurantId,
        plat_id: l.plat.id,
        nom_plat: l.plat.nom,
        quantite: l.quantite,
        prix_unitaire_fdj: l.prixUnitaireFdj,
        options_choisies: l.options as unknown as Json,
        jeton_suivi: jeton,
      }));

      const { error: erreurLignes } = await supabase.from("lignes_commande").insert(lignesAInserer);
      if (erreurLignes) throw erreurLignes;

      const { data: lues, error } = await supabase.rpc("suivi_commandes", {
        _suivis: [{ id: nouvelId, jeton }],
      });
      const commande = (lues as Commande[] | null)?.[0];
      if (error || !commande) throw error ?? new Error("Commande non créée");

      const lignesRecu: LigneCommande[] = panier.map((l, idx) => ({
        id: `${nouvelId}-l-${idx}`,
        commande_id: nouvelId,
        plat_id: l.plat.id,
        nom_plat: l.plat.nom,
        quantite: l.quantite,
        prix_unitaire_fdj: l.prixUnitaireFdj,
        options_choisies: l.options,
      }));
      const commandeComplete: Commande = {
        ...commande,
        note: notePropre,
        reference_paiement: estNumerique ? ref : null,
        telephone_client:
          telClientNorm.length >= 6 ? telClientNorm : (commande.telephone_client ?? null),
        code_promo_utilise: codePromoFinal ?? commande.code_promo_utilise ?? null,
        remise_fdj: remiseTotale,
        fidelite_utilisee: fideliteActiveUtilisee,
      };

      ajouterSuivi(commande.id, jeton);
      enregistrerDetailLocal(commande.id, { lignes: lignesRecu, note: notePropre });
      setDetailsLocaux((actuel) => ({
        ...actuel,
        [commande.id]: { lignes: lignesRecu, note: notePropre },
      }));
      setSuivis((actuel) => [commandeComplete, ...actuel]);
      setConfirmee({ commande: commandeComplete, lignes: lignesRecu });

      const quantitesCommandees = new Map<string, number>();
      panier.forEach((l) => {
        quantitesCommandees.set(l.plat.id, (quantitesCommandees.get(l.plat.id) ?? 0) + l.quantite);
      });
      setPlats((actuel) =>
        actuel.map((p) => {
          const qte = quantitesCommandees.get(p.id);
          if (!qte || p.stock_portions === null || p.stock_portions === undefined) return p;
          const restant = Math.max(0, p.stock_portions - qte);
          return {
            ...p,
            stock_portions: restant,
            disponible: restant === 0 ? false : p.disponible,
          };
        }),
      );

      setPanier([]);
      setNote("");
      setRefPaiement("");
      setTelPaiement("");
      setCodePromoSaisi("");
      setPromoApplique(null);
      setUtiliserFidelite(false);
      if (telClientNorm.length >= 6 && resto?.fidelite_active) {
        const { data: fidMaj } = await supabase.rpc("consulter_fidelite_client", {
          p_restaurant_id: restaurantId,
          p_telephone: telClientNorm,
        });
        if (fidMaj && (fidMaj as unknown as EtatFideliteClient).active) {
          setEtatFidelite(fidMaj as unknown as EtatFideliteClient);
        }
      }
      setPanierOuvert(false);
      toast.success("Commande envoyée en cuisine !");
    } catch (e) {
      const msg =
        e && typeof e === "object" && "message" in e
          ? String((e as { message: string }).message)
          : "";
      toast.error(
        msg.includes("ne prend pas") || msg.includes("promo")
          ? msg
          : "Impossible d'envoyer la commande. Réessayez.",
      );
    } finally {
      envoiEnCoursRef.current = false;
      setEnvoi(false);
    }
  }

  function ouvrirRecuCommande(commande: Commande, lignesExplicit?: LigneCommande[]) {
    const detail = detailsLocaux[commande.id];
    const lignesRecu = lignesExplicit ?? detail?.lignes ?? [];
    const commandeAvecNote: Commande = {
      ...commande,
      note: commande.note ?? detail?.note ?? null,
    };
    setTicketCible({ commande: commandeAvecNote, lignes: lignesRecu });
  }

  const requeteNorm = recherche.trim().toLowerCase();
  const platsAffiches = plats.filter((p) => {
    if (categorieActive !== null && p.categorie_id !== categorieActive) return false;
    if (!requeteNorm) return true;
    const nom = p.nom.toLowerCase();
    const desc = (p.description ?? "").toLowerCase();
    return nom.includes(requeteNorm) || desc.includes(requeteNorm);
  });
  const urlWhatsAppResto = resto?.telephone
    ? lienWhatsAppClient(resto.telephone, `Bonjour ${resto.nom},`)
    : null;

  if (resto === null) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6 text-center">
        <div>
          <h1 className="font-display text-3xl font-extrabold">{t.menu.notFoundTitle}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t.menu.notFoundDesc}</p>
          <Link to="/" className="mt-4 inline-block text-sm underline">
            Dalbo QR
          </Link>
        </div>
      </div>
    );
  }
  const cdServeur = secondesRestantesCooldown("serveur");
  const cdAddition = secondesRestantesCooldown("addition");

  return (
    <div className="min-h-screen bg-background pb-32 transition-colors duration-200">
      <header className="texture-grain relative overflow-hidden bg-sidebar px-4 pb-10 pt-6 text-sidebar-foreground transition-colors duration-200 sm:px-6 sm:pt-8">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-sidebar-accent px-3 py-1 text-xs font-medium uppercase tracking-widest">
              <QrCode className="size-3.5" /> {t.menu.qrBadge}
            </span>
            <div className="flex items-center gap-2">
              <LanguageSwitcher variant="dark" />
              <ThemeToggle
                variant="dark"
                labelLight={t.menu.lightMode}
                labelDark={t.menu.darkMode}
              />
              <InstallAppButton />
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3.5">
            {resto?.logo_url ? (
              <img
                src={resto.logo_url}
                alt=""
                className="size-14 shrink-0 rounded-2xl object-cover shadow-md ring-2 ring-sidebar-foreground/15 sm:size-16"
              />
            ) : null}
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-extrabold leading-tight sm:text-4xl">
                {resto?.nom ?? "…"}
              </h1>
              <p className="mt-1 max-w-xl text-xs text-sidebar-foreground/75 sm:text-sm">
                {resto?.adresse ? `${resto.adresse} — ` : ""}
                {t.menu.subtitle}
              </p>
            </div>
          </div>

          {resto ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
                  ferme
                    ? "border-destructive/40 bg-destructive/20 text-destructive-foreground"
                    : "border-emerald-400/35 bg-emerald-500/20 text-emerald-100",
                )}
              >
                <span
                  className={cn("size-2 rounded-full", ferme ? "bg-red-400" : "bg-emerald-400")}
                  aria-hidden="true"
                />
                {ferme ? t.menu.closedNow : t.menu.openNow}
                {etatOuverture?.resumeHoraires ? (
                  <span className="font-normal opacity-85">· {etatOuverture.resumeHoraires}</span>
                ) : null}
              </span>

              {resto.fidelite_active ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sidebar-primary/40 bg-sidebar-primary/20 px-2.5 py-1 text-xs font-semibold text-sidebar-foreground">
                  <Gift className="size-3.5 text-sidebar-primary" aria-hidden="true" />
                  {t.menu.loyaltyActive}
                </span>
              ) : null}

              {urlWhatsAppResto ? (
                <a
                  href={urlWhatsAppResto}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-sidebar-foreground/20 bg-sidebar-accent/70 px-2.5 py-1 text-xs font-semibold text-sidebar-foreground transition-colors hover:bg-sidebar-foreground/15"
                >
                  <MessageCircle className="size-3.5 text-emerald-400" aria-hidden="true" />
                  WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}

          {ferme ? (
            <div className="mt-4 flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive px-4 py-3 text-destructive-foreground">
              <Clock className="mt-0.5 size-5 shrink-0" />
              <div className="text-sm">
                <p className="font-bold">{t.menu.closedTitle}</p>
                <p className="mt-0.5 text-xs opacity-90">
                  {etatOuverture?.raison === "suspendu"
                    ? t.menu.closedSuspended
                    : (etatOuverture?.resumeHoraires ?? "")}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </header>

      <main className="mx-auto -mt-6 max-w-5xl space-y-5 px-4 sm:px-6">
        {suivis.length > 0 ? (
          <section className="space-y-2 rounded-3xl border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-bold">{t.menu.orderTracking}</h2>
            {suivis.map((c) => (
              <div
                key={c.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3 text-sm transition-colors duration-200",
                  c.statut === "annulee"
                    ? "border-destructive/50 bg-destructive/10"
                    : c.statut === "servie"
                      ? "border-success/40 bg-success/10"
                      : "bg-secondary",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {t.menu.orderNumber} #{c.numero} · {t.common.table} {c.numero_table}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {c.statut === "annulee"
                      ? t.menu.cancelledByResto
                      : `${LIBELLE_SUIVI[c.statut]} · ${LIBELLE_STATUT_PAIEMENT[c.statut_paiement]}`}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <span className="whitespace-nowrap font-display font-bold tabular-nums">
                    {formatFdj(c.total_fdj)}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9 rounded-full px-3 text-xs active:scale-[0.98]"
                    onClick={() => ouvrirRecuCommande(c)}
                  >
                    <Printer className="size-3.5" />
                    {t.common.receipt}
                  </Button>
                </div>
              </div>
            ))}
          </section>
        ) : null}

        <section
          aria-label="Actions rapides à table"
          className="grid grid-cols-2 gap-3 rounded-3xl border bg-card p-3 shadow-sm"
        >
          <Button
            type="button"
            variant="outline"
            className="min-h-[48px] flex-col gap-1 rounded-2xl py-3 text-xs font-semibold transition-all duration-200 active:scale-[0.98] sm:flex-row sm:text-sm"
            disabled={ferme || appelEnCours !== null || cdServeur > 0}
            onClick={() => void envoyerAppelServeur("serveur")}
          >
            <BellRing className="size-4 text-primary" />
            <span>
              {cdServeur > 0 ? `${t.menu.serverCooldown} (${cdServeur}s)` : t.menu.callServer}
            </span>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-[48px] flex-col gap-1 rounded-2xl py-3 text-xs font-semibold transition-all duration-200 active:scale-[0.98] sm:flex-row sm:text-sm"
            disabled={ferme || appelEnCours !== null || cdAddition > 0}
            onClick={() => void envoyerAppelServeur("addition")}
          >
            <Receipt className="size-4 text-amber-600" />
            <span>
              {cdAddition > 0 ? `${t.menu.billCooldown} (${cdAddition}s)` : t.menu.requestBill}
            </span>
          </Button>
        </section>

        <section className="rounded-3xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Utensils className="size-4 text-primary" />
            <h2 className="text-sm font-bold">{t.menu.yourTable}</h2>
          </div>
          <div className="mt-3 grid grid-cols-6 gap-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setTable(n)}
                className={cn(
                  "min-h-[44px] aspect-square rounded-xl border text-sm font-bold transition-all duration-200 active:scale-[0.96]",
                  table === n
                    ? "border-primary bg-primary text-primary-foreground shadow-sm"
                    : "bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {table ? `${t.menu.tableSelected} ${table}` : t.menu.selectTablePrompt}
          </p>
        </section>

        {offres.length > 0 ? (
          <section
            aria-label={t.menu.offers}
            className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 scrollbar-none"
          >
            {offres.map((o) => (
              <article
                key={o.id}
                className="min-w-[85%] snap-start rounded-3xl border border-primary/40 bg-primary/5 p-4 shadow-sm sm:min-w-[60%]"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge>{o.badge}</Badge>
                  {o.date_fin === jourLocal() ? (
                    <Badge variant="secondary" className="bg-accent text-accent-foreground">
                      {t.menu.lastDay}
                    </Badge>
                  ) : null}
                </div>
                <h3 className="mt-2 font-bold">{o.titre}</h3>
                {o.description ? (
                  <p className="mt-1 text-sm text-muted-foreground">{o.description}</p>
                ) : null}
                <p className="mt-2 text-xs font-medium text-primary">
                  {t.menu.validUntil} {dateCourte(o.date_fin)}
                </p>
              </article>
            ))}
          </section>
        ) : null}

        <div className="sticky top-0 z-20 -mx-4 space-y-2.5 border-b border-border/40 bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/85 sm:-mx-6 sm:px-6">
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

          <nav aria-label="Catégories" className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-none">
            {chargement ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-24 shrink-0 rounded-full" />
              ))
            ) : (
              <>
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
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategorieActive(c.id)}
                    className={cn(
                      "min-h-[40px] shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200 active:scale-[0.97]",
                      categorieActive === c.id
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border/80 bg-card text-foreground hover:bg-secondary",
                    )}
                  >
                    {c.nom}
                  </button>
                ))}
              </>
            )}
          </nav>
        </div>

        <section className="grid grid-cols-2 gap-3 pt-1 sm:gap-4 md:grid-cols-3">
          {chargement ? (
            Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-56 w-full rounded-2xl sm:h-64" />
            ))
          ) : platsAffiches.length === 0 ? (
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
            platsAffiches.map((plat) => {
              const aOptions = normaliserOptionsConfig(plat.options_config).length > 0;
              const lignesPlat = panier.filter((l) => l.plat.id === plat.id);
              const qteTotale = lignesPlat.reduce((s, l) => s + l.quantite, 0);
              const ligneSimple = !aOptions ? lignesPlat[0] : undefined;
              const stock = plat.stock_portions ?? null;
              const stockAtteint = stock !== null && qteTotale >= stock;
              return (
                <CartePlatMenu
                  key={plat.id}
                  plat={plat}
                  ferme={ferme}
                  quantite={qteTotale}
                  hasOptions={aOptions}
                  stockAtteint={stockAtteint}
                  onApercu={(p) => setPlatApercu(p)}
                  onAjouter={(p) => gererClicAjout(p)}
                  onDecrementer={
                    ligneSimple ? () => modifierQuantite(ligneSimple.cle, -1) : undefined
                  }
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

        {confirmee ? (
          <section className="rounded-3xl border border-success/40 bg-success/10 p-5 text-center shadow-sm">
            <CheckCircle2 className="mx-auto size-8 text-success" />
            <h2 className="mt-2 text-lg font-bold">
              {t.menu.orderConfirmedTitle} #{confirmee.commande.numero}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.common.table} {confirmee.commande.numero_table} —{" "}
              {formatFdj(confirmee.commande.total_fdj)}. {t.menu.kitchenNotified}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 min-h-[40px] rounded-full bg-background px-4 active:scale-[0.98]"
              onClick={() => ouvrirRecuCommande(confirmee.commande, confirmee.lignes)}
            >
              <Printer className="size-4" />
              {t.menu.downloadReceipt}
            </Button>
          </section>
        ) : null}
      </main>

      {nbArticles > 0 && !panierOuvert ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_28px_rgba(0,0,0,0.12)] backdrop-blur">
          <button
            type="button"
            onClick={() => setPanierOuvert(true)}
            className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 rounded-2xl bg-primary px-4 text-primary-foreground shadow-md transition-all duration-200 hover:bg-primary/95 active:scale-[0.98]"
          >
            <span className="inline-flex min-w-0 items-center gap-2.5">
              <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-foreground/20 text-xs font-extrabold tabular-nums">
                {nbArticles}
              </span>
              <span className="truncate text-sm font-bold sm:text-base">{t.menu.myCart}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-3">
              <span className="font-display text-sm font-extrabold tabular-nums sm:text-base">
                {formatFdj(totalFinal)}
              </span>
              <span className="rounded-xl bg-primary-foreground/15 px-3 py-1.5 text-xs font-bold sm:text-sm">
                {t.menu.viewCart}
              </span>
            </span>
          </button>
        </div>
      ) : null}

      <Sheet open={panierOuvert} onOpenChange={setPanierOuvert}>
        <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-3xl">
          <SheetHeader className="text-start">
            <SheetTitle className="font-display text-2xl">{t.menu.yourOrder}</SheetTitle>
            <SheetDescription>
              {table ? `${t.common.table} ${table}` : t.menu.noTableSelected}
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 px-4 pb-6">
            <ul className="divide-y rounded-2xl border bg-card">
              {panier.map((l) => {
                const resume = resumeOptionsChoisies(l.options);
                const stockMax = l.plat.stock_portions ?? null;
                const stockAtteintLigne =
                  stockMax !== null && quantiteDansPanierPourPlat(l.plat.id) >= stockMax;
                return (
                  <li key={l.cle} className="flex items-center gap-3 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{l.plat.nom}</p>
                      {resume ? <p className="mt-0.5 text-xs text-primary">{resume}</p> : null}
                      <p className="text-xs text-muted-foreground">
                        {formatFdj(l.prixUnitaireFdj)} × {l.quantite}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        size="icon"
                        variant="outline"
                        className="size-7 rounded-full"
                        onClick={() => modifierQuantite(l.cle, -1)}
                        aria-label="Retirer"
                      >
                        <Minus className="size-3.5" />
                      </Button>
                      <span className="w-4 text-center text-xs font-bold tabular-nums">
                        {l.quantite}
                      </span>
                      <Button
                        size="icon"
                        variant="outline"
                        className="size-7 rounded-full"
                        disabled={ferme || stockAtteintLigne}
                        onClick={() => modifierQuantite(l.cle, 1)}
                        aria-label="Ajouter"
                      >
                        <Plus className="size-3.5" />
                      </Button>
                    </div>
                    <span className="w-20 text-right text-sm font-bold">
                      {formatFdj(l.prixUnitaireFdj * l.quantite)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div>
              <h3 className="mb-2 text-sm font-bold">{t.menu.paymentMethod}</h3>
              <div className="grid gap-2">
                {modesActifs.map(({ mode: valeur }) => {
                  const Icone = iconePourMode(valeur);
                  return (
                    <button
                      key={valeur}
                      type="button"
                      onClick={() => setMode(valeur)}
                      className={cn(
                        "flex min-h-[56px] items-center gap-3 rounded-2xl border p-3 text-start transition-all duration-200 active:scale-[0.99]",
                        mode === valeur
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "bg-card hover:bg-secondary",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-xl",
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
                        <span className="block text-xs text-muted-foreground">
                          {SOUS_TITRE_PAIEMENT[valeur]}
                        </span>
                      </span>
                      {mode === valeur ? <CheckCircle2 className="size-5 text-primary" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {estModePaiementNumerique(mode) ? (
              <div className="space-y-3 rounded-2xl border border-primary/40 bg-primary/5 p-3">
                <p className="text-sm font-semibold">
                  {t.menu.payWith} {LIBELLE_PAIEMENT[mode]}
                </p>
                {compteActif?.numero ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border bg-background px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">
                        {mode === "cacpay" || mode === "eab" || mode === "bcipay"
                          ? t.menu.merchantAccount
                          : t.menu.restaurantNumber}
                      </p>
                      <p className="truncate font-mono text-sm font-bold" dir="ltr">
                        {compteActif.numero}
                      </p>
                      {compteActif.titulaire ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {t.menu.accountHolder} :{" "}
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
                      className="min-h-[38px]"
                      onClick={() => void copierCompteRestaurant(compteActif.numero)}
                    >
                      <Copy className="size-3.5" />
                      {t.common.copy}
                    </Button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">{t.menu.restaurantNumber} —</p>
                )}
                <Input
                  className="h-11"
                  value={telPaiement}
                  onChange={(e) => setTelPaiement(e.target.value)}
                  placeholder={t.menu.phonePlaceholder}
                  inputMode="tel"
                  dir="ltr"
                />
                <Input
                  className="h-11 uppercase"
                  value={refPaiement}
                  onChange={(e) => setRefPaiement(e.target.value)}
                  placeholder={t.menu.refPlaceholder}
                />
              </div>
            ) : null}

            <div className="space-y-2 rounded-2xl border bg-card p-3.5">
              <h3 className="flex items-center gap-1.5 text-sm font-bold">
                <Tag className="size-4 text-primary" /> {t.menu.promoCode}
              </h3>
              {promoApplique?.valide ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-success/40 bg-success/10 px-3 py-2 text-xs">
                  <div>
                    <p className="font-bold text-success">
                      {promoApplique.code} — {t.menu.promoApplied} (-{formatFdj(remisePromoFdj)})
                    </p>
                    <p className="text-muted-foreground">{promoApplique.message}</p>
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8 rounded-full"
                    onClick={() => {
                      setPromoApplique(null);
                      setCodePromoSaisi("");
                    }}
                    aria-label="Retirer le code promo"
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    value={codePromoSaisi}
                    onChange={(e) => setCodePromoSaisi(e.target.value.toUpperCase())}
                    placeholder="BIENVENUE10"
                    className="h-11 uppercase"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 px-4"
                    disabled={validationPromoEnCours || !codePromoSaisi.trim()}
                    onClick={() => void appliquerCodePromo()}
                  >
                    {validationPromoEnCours ? t.menu.verifying : t.menu.apply}
                  </Button>
                </div>
              )}
            </div>

            {resto?.fidelite_active ? (
              <div className="space-y-2.5 rounded-2xl border bg-card p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold">
                    <Gift className="size-4 text-primary" /> {t.menu.loyaltyPhone}
                  </h3>
                  <span className="text-[11px] text-muted-foreground">
                    -
                    {resto.fidelite_type_remise === "montant_fixe"
                      ? formatFdj(resto.fidelite_valeur_remise ?? 0)
                      : `${resto.fidelite_valeur_remise ?? 10} %`}{" "}
                    / {resto.fidelite_seuil_commandes ?? 5} {t.menu.orders}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Input
                    className="h-11"
                    value={telClient}
                    onChange={(e) => setTelClient(e.target.value)}
                    placeholder={t.menu.phonePlaceholder}
                    inputMode="tel"
                    dir="ltr"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 px-4"
                    disabled={
                      rechercheFideliteEnCours || normaliserTelephoneClient(telClient).length < 6
                    }
                    onClick={() => void verifierFideliteClient(telClient)}
                  >
                    {rechercheFideliteEnCours ? "…" : t.menu.verify}
                  </Button>
                </div>

                {etatFidelite ? (
                  <div className="space-y-2 rounded-xl bg-secondary/50 p-3 text-xs">
                    <div className="flex items-center justify-between font-semibold">
                      <span>{t.menu.loyaltyProgress}</span>
                      <span>
                        {etatFidelite.progression}/{etatFidelite.seuil_commandes} {t.menu.orders} (
                        {etatFidelite.nb_commandes})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{
                          width: `${Math.min(100, Math.round((etatFidelite.progression / Math.max(1, etatFidelite.seuil_commandes)) * 100))}%`,
                        }}
                      />
                    </div>
                    {etatFidelite.recompenses_disponibles > 0 ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="font-semibold text-success">
                          {etatFidelite.recompenses_disponibles} {t.menu.rewardAvailable}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant={utiliserFidelite ? "default" : "outline"}
                          className="h-8 rounded-full text-xs"
                          onClick={() => setUtiliserFidelite((v) => !v)}
                        >
                          {utiliserFidelite
                            ? `${t.menu.rewardActivated} (-${formatFdj(remiseFideliteFdj)})`
                            : `${t.menu.useReward} (-${
                                etatFidelite.type_remise === "montant_fixe"
                                  ? formatFdj(etatFidelite.valeur_remise)
                                  : `${etatFidelite.valeur_remise} %`
                              })`}
                        </Button>
                      </div>
                    ) : (
                      <p className="text-muted-foreground">
                        {Math.max(1, etatFidelite.seuil_commandes - etatFidelite.progression)}{" "}
                        {t.menu.orders}
                      </p>
                    )}
                  </div>
                ) : null}
              </div>
            ) : null}

            <div>
              <h3 className="mb-2 text-sm font-bold">{t.menu.kitchenNote}</h3>
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.menu.kitchenNotePlaceholder}
                rows={2}
              />
            </div>

            <div className="space-y-1.5 rounded-2xl bg-secondary p-4">
              {remiseFdj > 0 ? (
                <>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t.common.subtotal}</span>
                    <span className="tabular-nums">{formatFdj(total)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-success">
                    <span>
                      {t.common.discount}
                      {promoApplique?.valide && promoApplique.code
                        ? ` (${promoApplique.code})`
                        : ""}
                    </span>
                    <span className="tabular-nums">-{formatFdj(remiseFdj)}</span>
                  </div>
                </>
              ) : null}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{t.common.total}</span>
                <span className="font-display text-xl font-bold tabular-nums">
                  {formatFdj(totalFinal)}
                </span>
              </div>
            </div>

            <Button
              className="h-14 w-full rounded-2xl text-base shadow-md transition-all duration-200 active:scale-[0.98]"
              disabled={envoi || !table || ferme}
              onClick={() => void envoyerCommande()}
            >
              {envoi ? <Loader2 className="size-5 animate-spin" /> : <ChefHat className="size-5" />}
              {ferme
                ? t.menu.restaurantClosedBtn
                : envoi
                  ? t.menu.sending
                  : `${t.menu.orderBtn} · ${formatFdj(totalFinal)} · ${LIBELLE_PAIEMENT[mode]}`}
            </Button>
            {!table ? (
              <Badge variant="secondary" className="w-full justify-center py-2">
                {t.menu.selectTableToOrder}
              </Badge>
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      <DialoguePlat
        plat={platApercu}
        quantiteEnPanier={platApercu ? quantiteDansPanierPourPlat(platApercu.id) : 0}
        ferme={ferme}
        onFermer={() => setPlatApercu(null)}
        onAjouter={(plat, options) => {
          if (!ajouterLigne(plat, options)) return;
          const resume = resumeOptionsChoisies(options);
          toast.success(`${plat.nom} — ${t.common.add}`, {
            description: resume || undefined,
          });
          setPlatApercu(null);
        }}
      />

      <Dialog
        open={appelEnAttenteTable !== null}
        onOpenChange={(ouvert) => !ouvert && setAppelEnAttenteTable(null)}
      >
        <DialogContent className="rounded-3xl sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold">
              {appelEnAttenteTable === "addition" ? t.menu.chooseTableBill : t.menu.chooseTableCall}
            </DialogTitle>
            <DialogDescription>{t.menu.chooseTableDesc}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-2 pt-2">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <Button
                key={n}
                type="button"
                variant="outline"
                className="h-11 rounded-xl font-bold"
                onClick={() => {
                  const typeCible = appelEnAttenteTable;
                  setTable(n);
                  setAppelEnAttenteTable(null);
                  if (typeCible) {
                    void envoyerAppelServeur(typeCible, n);
                  }
                }}
              >
                {n}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <TicketImpression
        ouvert={!!ticketCible}
        onFermer={() => setTicketCible(null)}
        commande={ticketCible?.commande ?? null}
        lignes={ticketCible?.lignes ?? []}
        restaurant={{
          nom: resto?.nom ?? "Restaurant",
          adresse: resto?.adresse ?? null,
          telephone: resto?.telephone ?? null,
        }}
        modeInitial="client"
        modesAutorises={["client"]}
        formatInitial="pdf"
      />
    </div>
  );
}

function DialoguePlat({
  plat,
  quantiteEnPanier,
  ferme,
  onFermer,
  onAjouter,
}: {
  plat: Plat | null;
  quantiteEnPanier: number;
  ferme: boolean;
  onFermer: () => void;
  onAjouter: (plat: Plat, options: OptionChoisie[]) => void;
}) {
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const groupes: GroupeOptionPlat[] = useMemo(
    () => (plat ? normaliserOptionsConfig(plat.options_config) : []),
    [plat],
  );

  useEffect(() => {
    setSelections({});
  }, [plat?.id]);

  const optionsChoisies: OptionChoisie[] = useMemo(() => {
    const res: OptionChoisie[] = [];
    for (const g of groupes) {
      const ids = selections[g.id] ?? [];
      for (const ch of g.choix) {
        if (ids.includes(ch.id)) {
          res.push({
            groupe: g.nom,
            nom: ch.nom,
            prix_supplement_fdj: ch.prix_supplement_fdj,
          });
        }
      }
    }
    return res;
  }, [groupes, selections]);

  const manquants = useMemo(
    () => groupes.filter((g) => g.obligatoire && (selections[g.id]?.length ?? 0) === 0),
    [groupes, selections],
  );

  const prixTotalUnitaire = (plat?.prix_fdj ?? 0) + supplementOptionsFdj(optionsChoisies);

  function basculerChoix(groupe: GroupeOptionPlat, choixId: string) {
    setSelections((actuel) => {
      const deja = actuel[groupe.id] ?? [];
      if (groupe.type === "unique") {
        const meme = deja.length === 1 && deja[0] === choixId;
        return {
          ...actuel,
          [groupe.id]: meme && !groupe.obligatoire ? [] : [choixId],
        };
      }
      const present = deja.includes(choixId);
      return {
        ...actuel,
        [groupe.id]: present ? deja.filter((id) => id !== choixId) : [...deja, choixId],
      };
    });
  }

  return (
    <Dialog open={!!plat} onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl p-0 sm:max-w-md">
        {plat ? (
          <>
            {resoudreImagePlat(plat.image_url) ? (
              <div className="aspect-[4/3] w-full overflow-hidden bg-secondary">
                <img
                  src={resoudreImagePlat(plat.image_url) ?? ""}
                  alt={plat.nom}
                  referrerPolicy="no-referrer"
                  className="size-full object-cover"
                />
              </div>
            ) : null}
            <div className="space-y-4 p-6">
              <DialogHeader className="text-left">
                <DialogTitle className="font-display text-2xl font-extrabold">
                  {plat.nom}
                </DialogTitle>
                {plat.description ? (
                  <DialogDescription className="text-sm">{plat.description}</DialogDescription>
                ) : null}
              </DialogHeader>

              {groupes.length > 0 ? (
                <div className="space-y-4 border-t pt-3">
                  {groupes.map((g) => {
                    const choisis = selections[g.id] ?? [];
                    const manquant = g.obligatoire && choisis.length === 0;
                    return (
                      <div key={g.id} className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold">{g.nom}</p>
                          <span
                            className={cn(
                              "text-xs font-semibold",
                              manquant ? "text-destructive" : "text-muted-foreground",
                            )}
                          >
                            {g.obligatoire ? "Obligatoire" : "Optionnel"} ·{" "}
                            {g.type === "unique" ? "1 choix" : "Plusieurs choix"}
                          </span>
                        </div>
                        <div className="grid gap-1.5">
                          {g.choix.map((ch) => {
                            const actif = choisis.includes(ch.id);
                            return (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => basculerChoix(g, ch.id)}
                                className={cn(
                                  "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors",
                                  actif
                                    ? "border-primary bg-primary/10 font-semibold"
                                    : "bg-card hover:bg-secondary",
                                )}
                              >
                                <span className="flex items-center gap-2.5">
                                  <span
                                    className={cn(
                                      "grid size-4 place-items-center border",
                                      g.type === "unique" ? "rounded-full" : "rounded",
                                      actif
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-muted-foreground/50",
                                    )}
                                  >
                                    {actif ? <Check className="size-3" /> : null}
                                  </span>
                                  <span>{ch.nom}</span>
                                </span>
                                <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                                  {ch.prix_supplement_fdj > 0
                                    ? `+${formatFdj(ch.prix_supplement_fdj)}`
                                    : "Inclus"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}

              {manquants.length > 0 ? (
                <p className="text-xs font-medium text-destructive">
                  Sélection requise : {manquants.map((m) => m.nom).join(", ")}
                </p>
              ) : null}

              <div className="flex items-center justify-between gap-4 border-t pt-3">
                <div>
                  <span className="block text-xs text-muted-foreground">Prix unitaire</span>
                  <span className="font-display text-2xl font-extrabold tabular-nums text-primary">
                    {formatFdj(prixTotalUnitaire)}
                  </span>
                </div>
                {(() => {
                  const stock = plat.stock_portions ?? null;
                  const epuise = !plat.disponible || stock === 0;
                  const stockAtteint = stock !== null && quantiteEnPanier >= stock;
                  return (
                    <Button
                      className="rounded-full px-5"
                      disabled={ferme || epuise || stockAtteint || manquants.length > 0}
                      onClick={() => onAjouter(plat, optionsChoisies)}
                    >
                      <Plus className="size-4" />
                      {epuise
                        ? "Épuisé"
                        : stockAtteint
                          ? "Stock max atteint"
                          : ferme
                            ? "Fermé"
                            : `Ajouter · ${formatFdj(prixTotalUnitaire)}`}
                    </Button>
                  );
                })()}
              </div>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
