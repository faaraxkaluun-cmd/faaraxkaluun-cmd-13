export type Categorie = {
  id: string;
  nom: string;
  description: string | null;
  ordre: number;
  restaurant_id: string;
};

export type ChoixOptionPlat = {
  id: string;
  nom: string;
  prix_supplement_fdj: number;
};

export type GroupeOptionPlat = {
  id: string;
  nom: string;
  type: "unique" | "multiple";
  obligatoire: boolean;
  choix: ChoixOptionPlat[];
};

export type OptionChoisie = {
  groupe: string;
  nom: string;
  prix_supplement_fdj: number;
};

export type Plat = {
  id: string;
  restaurant_id: string;
  categorie_id: string;
  nom: string;
  description: string | null;
  prix_fdj: number;
  image_url: string | null;
  disponible: boolean;
  ordre: number;
  options_config?: GroupeOptionPlat[] | null;
  stock_portions?: number | null;
};

export type TypeAppelServeur = "serveur" | "addition";
export type StatutAppelServeur = "en_attente" | "traite";

export type AppelServeur = {
  id: string;
  restaurant_id: string;
  numero_table: number;
  type: TypeAppelServeur;
  statut: StatutAppelServeur;
  note: string | null;
  created_at: string;
  traite_at: string | null;
};

export type ModePaiement = "dmoney" | "waafi" | "cacpay" | "sabapay" | "eab" | "bcipay" | "especes";
export type ModePaiementNumerique = Exclude<ModePaiement, "especes">;
export type StatutPaiement = "en_attente" | "paye" | "echoue";
export type StatutCommande = "nouvelle" | "en_preparation" | "prete" | "servie" | "annulee";

export const MODES_PAIEMENT_ORDRE: ModePaiement[] = [
  "dmoney",
  "waafi",
  "cacpay",
  "sabapay",
  "eab",
  "bcipay",
  "especes",
];

export const MODES_PAIEMENT_NUMERIQUES: ModePaiementNumerique[] = [
  "dmoney",
  "waafi",
  "cacpay",
  "sabapay",
  "eab",
  "bcipay",
];

export type ComptePaiementConfig = {
  actif: boolean;
  numero?: string;
  titulaire?: string;
};

export type ComptesPaiementConfig = Partial<Record<ModePaiement, ComptePaiementConfig>>;

export type ComptePaiementNormalise = {
  actif: boolean;
  numero: string;
  titulaire: string;
};

export type Commande = {
  id: string;
  restaurant_id: string;
  numero: number;
  numero_table: number;

  total_fdj: number;
  mode_paiement: ModePaiement;
  statut_paiement: StatutPaiement;
  statut: StatutCommande;
  note: string | null;
  created_at: string;
  servie_at: string | null;
  reference_paiement?: string | null;
  telephone_paiement?: string | null;
  paiement_verifie_at?: string | null;
  type_commande?: TypeCommande;
  nom_client?: string | null;
  telephone_client?: string | null;
  adresse_livraison?: string | null;
  frais_livraison_fdj?: number;
  montant_paye_fdj?: number;
  code_promo_utilise?: string | null;
  remise_fdj?: number;
  fidelite_utilisee?: boolean;
};

export type TypeRemise = "pourcentage" | "montant_fixe";

export type PaiementAddition = {
  id: string;
  commande_id: string;
  restaurant_id: string;
  montant_fdj: number;
  mode_paiement: ModePaiement;
  reference: string | null;
  payeur_label: string | null;
  created_at: string;
};

export type CodePromo = {
  id: string;
  restaurant_id: string;
  code: string;
  type_remise: TypeRemise;
  valeur_remise: number;
  minimum_commande_fdj: number;
  date_fin: string | null;
  max_utilisations: number | null;
  utilisations_actuelles: number;
  actif: boolean;
  created_at: string;
};

export type FideliteClient = {
  id: string;
  restaurant_id: string;
  telephone: string;
  nb_commandes: number;
  total_depense_fdj: number;
  recompenses_disponibles: number;
  recompenses_utilisees: number;
  derniere_commande_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ResultatValidationPromo = {
  valide: boolean;
  message: string;
  code?: string;
  type_remise?: TypeRemise;
  valeur_remise?: number;
  remise_fdj: number;
};

export type EtatFideliteClient = {
  active: boolean;
  telephone: string;
  nb_commandes: number;
  total_depense_fdj: number;
  seuil_commandes: number;
  type_remise: TypeRemise;
  valeur_remise: number;
  recompenses_disponibles: number;
  progression: number;
};

export type TypeCommande = "sur_place" | "retrait" | "livraison";

/** Indique si une commande est à distance (livraison, retrait ou table 0). */
export function estCommandeDistance(c: Pick<Commande, "numero_table" | "type_commande">): boolean {
  return c.type_commande === "livraison" || c.type_commande === "retrait" || c.numero_table === 0;
}

/** « Table 5 », « RETRAIT » ou « LIVRAISON » selon le type de commande (jamais « Table 0 »). */
export function libelleTable(c: Pick<Commande, "numero_table" | "type_commande">): string {
  if (c.type_commande === "livraison") return "LIVRAISON";
  if (c.type_commande === "retrait") return "RETRAIT";
  if (c.numero_table === 0) return "RETRAIT / À EMPORTER";
  return `Table ${c.numero_table}`;
}

/** Construit un lien WhatsApp wa.me propre (ajoute l'indicatif Djibouti +253 si numéro local à 8 chiffres). */
export function lienWhatsAppClient(
  telephone: string | null | undefined,
  message?: string,
): string | null {
  if (!telephone) return null;
  const chiffres = telephone.replace(/\D/g, "");
  if (chiffres.length < 8) return null;
  const numeroIntl = chiffres.length === 8 ? `253${chiffres}` : chiffres;
  const base = `https://wa.me/${numeroIntl}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export type Restaurant = {
  id: string;
  nom: string;
  slug: string;
  logo_url: string | null;
  telephone: string | null;
  adresse: string | null;
  statut_abonnement: string;
  comptes_paiement?: ComptesPaiementConfig | null;
  fidelite_active?: boolean;
  fidelite_seuil_commandes?: number;
  fidelite_type_remise?: TypeRemise;
  fidelite_valeur_remise?: number;
  created_at: string;
};

export const LIBELLE_ABONNEMENT: Record<string, string> = {
  actif: "Actif",
  essai: "Essai",
  expire: "Expiré",
};

export type LigneCommande = {
  id: string;
  commande_id: string;
  plat_id: string | null;
  nom_plat: string;
  quantite: number;
  prix_unitaire_fdj: number;
  options_choisies?: OptionChoisie[] | null;
};

export function normaliserOptionsConfig(brut: unknown): GroupeOptionPlat[] {
  if (!Array.isArray(brut)) return [];
  return brut
    .filter((g): g is Record<string, unknown> => !!g && typeof g === "object")
    .map((g, gi) => {
      const choixBruts = Array.isArray(g["choix"]) ? g["choix"] : [];
      const choix: ChoixOptionPlat[] = choixBruts
        .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
        .map((c, ci) => ({
          id: typeof c["id"] === "string" && c["id"] ? c["id"] : `ch-${gi}-${ci}`,
          nom: typeof c["nom"] === "string" ? c["nom"].trim() : "",
          prix_supplement_fdj: Math.max(0, Math.round(Number(c["prix_supplement_fdj"] ?? 0) || 0)),
        }))
        .filter((c) => c.nom.length > 0);
      return {
        id: typeof g["id"] === "string" && g["id"] ? g["id"] : `grp-${gi}`,
        nom: typeof g["nom"] === "string" ? g["nom"].trim() : "",
        type: g["type"] === "multiple" ? ("multiple" as const) : ("unique" as const),
        obligatoire: Boolean(g["obligatoire"]),
        choix,
      };
    })
    .filter((g) => g.nom.length > 0 && g.choix.length > 0);
}

export function normaliserOptionsChoisies(brut: unknown): OptionChoisie[] {
  if (!Array.isArray(brut)) return [];
  return brut
    .filter((o): o is Record<string, unknown> => !!o && typeof o === "object")
    .map((o) => ({
      groupe: typeof o["groupe"] === "string" ? o["groupe"].trim() : "",
      nom: typeof o["nom"] === "string" ? o["nom"].trim() : "",
      prix_supplement_fdj: Math.max(0, Math.round(Number(o["prix_supplement_fdj"] ?? 0) || 0)),
    }))
    .filter((o) => o.nom.length > 0);
}

export function supplementOptionsFdj(options: OptionChoisie[] | null | undefined): number {
  if (!options || options.length === 0) return 0;
  return options.reduce((s, o) => s + Math.max(0, Math.round(o.prix_supplement_fdj || 0)), 0);
}

export function cleOptionsChoisies(options: OptionChoisie[] | null | undefined): string {
  const norm = normaliserOptionsChoisies(options);
  if (norm.length === 0) return "";
  return norm
    .map((o) => `${o.groupe}::${o.nom}::${o.prix_supplement_fdj}`)
    .sort()
    .join("|");
}

export function resumeOptionsChoisies(options: OptionChoisie[] | null | undefined): string {
  const norm = normaliserOptionsChoisies(options);
  if (norm.length === 0) return "";
  return norm
    .map((o) =>
      o.prix_supplement_fdj > 0 ? `${o.nom} (+${formatFdj(o.prix_supplement_fdj)})` : o.nom,
    )
    .join(", ");
}

export const LIBELLE_PAIEMENT: Record<ModePaiement, string> = {
  dmoney: "D-Money",
  waafi: "Waafi",
  cacpay: "CAC Pay",
  sabapay: "SabaPay",
  eab: "EAB",
  bcipay: "BCI Pay",
  especes: "Espèces",
};

export const SOUS_TITRE_PAIEMENT: Record<ModePaiement, string> = {
  dmoney: "Code de transaction vérifié par le restaurant",
  waafi: "Portefeuille mobile Waafi",
  cacpay: "Paiement mobile & compte CAC Bank",
  sabapay: "Portefeuille mobile SabaPay",
  eab: "Virement / paiement East Africa Bank",
  bcipay: "Paiement bancaire BCI Pay",
  especes: "À régler au serveur / à la caisse",
};

export function estModePaiementNumerique(mode: ModePaiement): mode is ModePaiementNumerique {
  return mode !== "especes";
}

/**
 * Normalise la configuration `comptes_paiement` d'un restaurant.
 * Rétrocompatibilité : si `comptes_paiement` est vide `{}`, active par défaut
 * `dmoney`, `waafi` et `especes` avec `telephoneFallback` pour D-Money et Waafi.
 */
export function normaliserComptesPaiement(
  brut: unknown,
  telephoneFallback?: string | null,
): Record<ModePaiement, ComptePaiementNormalise> {
  const telDefaut = typeof telephoneFallback === "string" ? telephoneFallback.trim() : "";
  const obj =
    brut && typeof brut === "object" && !Array.isArray(brut)
      ? (brut as Record<string, unknown>)
      : null;

  const aDesCles =
    obj !== null &&
    MODES_PAIEMENT_ORDRE.some((m) => {
      const v = obj[m];
      return v !== undefined && v !== null && typeof v === "object";
    });

  if (!aDesCles) {
    return {
      dmoney: { actif: true, numero: telDefaut, titulaire: "" },
      waafi: { actif: true, numero: telDefaut, titulaire: "" },
      cacpay: { actif: false, numero: "", titulaire: "" },
      sabapay: { actif: false, numero: "", titulaire: "" },
      eab: { actif: false, numero: "", titulaire: "" },
      bcipay: { actif: false, numero: "", titulaire: "" },
      especes: { actif: true, numero: "", titulaire: "" },
    };
  }

  const resultat = {} as Record<ModePaiement, ComptePaiementNormalise>;
  for (const mode of MODES_PAIEMENT_ORDRE) {
    const entree = obj[mode];
    if (entree && typeof entree === "object" && !Array.isArray(entree)) {
      const rec = entree as Record<string, unknown>;
      resultat[mode] = {
        actif: Boolean(rec["actif"]),
        numero: typeof rec["numero"] === "string" ? rec["numero"].trim() : "",
        titulaire: typeof rec["titulaire"] === "string" ? rec["titulaire"].trim() : "",
      };
    } else {
      resultat[mode] = { actif: false, numero: "", titulaire: "" };
    }
  }
  return resultat;
}

/** Retourne la liste ordonnée des moyens de paiement activés pour le restaurant côté client. */
export function modesPaiementActifs(
  brut: unknown,
  telephoneFallback?: string | null,
): Array<{ mode: ModePaiement; numero: string; titulaire: string }> {
  const norm = normaliserComptesPaiement(brut, telephoneFallback);
  const telDefaut = typeof telephoneFallback === "string" ? telephoneFallback.trim() : "";
  const actifs = MODES_PAIEMENT_ORDRE.filter((m) => norm[m].actif).map((mode) => {
    const cfg = norm[mode];
    const numero =
      mode === "especes"
        ? ""
        : cfg.numero || (mode === "dmoney" || mode === "waafi" ? telDefaut : "");
    return {
      mode,
      numero,
      titulaire: cfg.titulaire,
    };
  });
  return actifs.length > 0 ? actifs : [{ mode: "especes", numero: "", titulaire: "" }];
}

export const LIBELLE_STATUT_PAIEMENT: Record<StatutPaiement, string> = {
  en_attente: "Paiement en attente",
  paye: "Payé",
  echoue: "Paiement échoué",
};

export const LIBELLE_STATUT: Record<StatutCommande, string> = {
  nouvelle: "Nouvelle",
  en_preparation: "En préparation",
  prete: "Prête",
  servie: "Servie",
  annulee: "Annulée",
};

export function formatFdj(montant: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(montant)} FDJ`;
}

export function normaliserTelephoneClient(tel: string): string {
  return tel.replace(/[^0-9+]/g, "");
}

export function calculerRemiseFdj(
  sousTotal: number,
  typeRemise: TypeRemise,
  valeur: number,
): number {
  const base = Math.max(0, Math.round(sousTotal));
  if (base === 0 || valeur <= 0) return 0;
  if (typeRemise === "pourcentage") {
    return Math.min(base, Math.round((base * Math.min(100, valeur)) / 100));
  }
  return Math.min(base, Math.round(valeur));
}

export function heureCourte(iso: string): string {
  return new Date(iso).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ilYA(iso: string): string {
  const secondes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (secondes < 60) return "à l'instant";
  const minutes = Math.floor(secondes / 60);
  if (minutes < 60) return `il y a ${minutes} min`;
  const heures = Math.floor(minutes / 60);
  if (heures < 24) return `il y a ${heures} h`;
  return `il y a ${Math.floor(heures / 24)} j`;
}

/** Bip de notification synthétisé (aucun fichier audio requis). */
export function jouerBip() {
  if (typeof window === "undefined") return;
  const AudioCtor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return;
  try {
    const ctx = new AudioCtor();
    const maintenant = ctx.currentTime;
    [880, 1174].forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const debut = maintenant + index * 0.18;
      gain.gain.setValueAtTime(0.0001, debut);
      gain.gain.exponentialRampToValueAtTime(0.25, debut + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, debut + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(debut);
      osc.stop(debut + 0.18);
    });
    window.setTimeout(() => void ctx.close(), 900);
  } catch {
    /* audio indisponible */
  }
}

/** Vibration d'alerte sur Android (sans effet ni erreur sur iOS / navigateurs non compatibles). */
export function vibrerAlerte() {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate([200, 100, 200]);
  } catch {
    /* vibration non supportée */
  }
}

/** Génère un jeton secret (192 bits) utilisé pour authentifier le suivi d'une commande anonyme. */
export function genererJetonSuivi(): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

export const JOURS_SEMAINE: { valeur: number; court: string; nom: string }[] = [
  { valeur: 1, court: "Lun", nom: "Lundi" },
  { valeur: 2, court: "Mar", nom: "Mardi" },
  { valeur: 3, court: "Mer", nom: "Mercredi" },
  { valeur: 4, court: "Jeu", nom: "Jeudi" },
  { valeur: 5, court: "Ven", nom: "Vendredi" },
  { valeur: 6, court: "Sam", nom: "Samedi" },
  { valeur: 0, court: "Dim", nom: "Dimanche" },
];

function parserMinutes(hhmm: string | null | undefined, defautMinutes: number): number {
  if (!hhmm) return defautMinutes;
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm.trim());
  if (!m) return defautMinutes;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) {
    return defautMinutes;
  }
  return h * 60 + min;
}

const JOURS_EN_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function heureEtJourDjibouti(maintenant: Date): { jour: number; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Djibouti",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(maintenant);
    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
    const hourStr = parts.find((p) => p.type === "hour")?.value ?? "12";
    const minStr = parts.find((p) => p.type === "minute")?.value ?? "00";
    const hour = Number(hourStr) % 24;
    const min = Number(minStr) % 60;
    return {
      jour: JOURS_EN_INDEX[weekday] ?? maintenant.getUTCDay(),
      minutes: hour * 60 + min,
    };
  } catch {
    const utcMs = maintenant.getTime() + 3 * 60 * 60 * 1000;
    const dj = new Date(utcMs);
    return {
      jour: dj.getUTCDay(),
      minutes: dj.getUTCHours() * 60 + dj.getUTCMinutes(),
    };
  }
}

export type EtatOuvertureRestaurant = {
  ouvert: boolean;
  raison: "suspendu" | "boutique_fermee" | "jour_ferme" | "hors_horaires" | "ouvert";
  resumeHoraires: string;
};

export function estRestaurantOuvert(
  resto: {
    statut_abonnement?: string | null;
    boutique_active?: boolean | null;
    horaires?: string | null;
    horaires_auto?: boolean | null;
    heure_ouverture?: string | null;
    heure_fermeture?: string | null;
    jours_fermes?: number[] | null;
  },
  maintenant: Date = new Date(),
): EtatOuvertureRestaurant {
  const ouvTxt = resto.heure_ouverture?.slice(0, 5) || "11:00";
  const fermTxt = resto.heure_fermeture?.slice(0, 5) || "23:00";
  const resumeHoraires = resto.horaires?.trim() ? resto.horaires.trim() : `${ouvTxt} – ${fermTxt}`;

  if (resto.statut_abonnement && ["suspendu", "expire"].includes(resto.statut_abonnement)) {
    return { ouvert: false, raison: "suspendu", resumeHoraires };
  }
  if (resto.boutique_active === false) {
    return { ouvert: false, raison: "boutique_fermee", resumeHoraires };
  }
  if (!resto.horaires_auto) {
    return { ouvert: true, raison: "ouvert", resumeHoraires };
  }

  const { jour, minutes } = heureEtJourDjibouti(maintenant);
  const joursFermes = Array.isArray(resto.jours_fermes) ? resto.jours_fermes : [];
  const ouvMin = parserMinutes(ouvTxt, 11 * 60);
  const fermMin = parserMinutes(fermTxt, 23 * 60);

  // Cas fermeture après minuit (ex: 18:00 -> 02:00)
  if (ouvMin > fermMin) {
    if (minutes >= ouvMin) {
      if (joursFermes.includes(jour)) {
        return { ouvert: false, raison: "jour_ferme", resumeHoraires };
      }
      return { ouvert: true, raison: "ouvert", resumeHoraires };
    }
    if (minutes < fermMin) {
      const jourVeille = (jour + 6) % 7;
      if (joursFermes.includes(jourVeille)) {
        return { ouvert: false, raison: "jour_ferme", resumeHoraires };
      }
      return { ouvert: true, raison: "ouvert", resumeHoraires };
    }
    if (joursFermes.includes(jour)) {
      return { ouvert: false, raison: "jour_ferme", resumeHoraires };
    }
    return { ouvert: false, raison: "hors_horaires", resumeHoraires };
  }

  // Cas classique (ouverture <= fermeture dans la même journée)
  if (joursFermes.includes(jour)) {
    return { ouvert: false, raison: "jour_ferme", resumeHoraires };
  }
  if (ouvMin === fermMin) {
    return { ouvert: true, raison: "ouvert", resumeHoraires };
  }
  if (minutes >= ouvMin && minutes < fermMin) {
    return { ouvert: true, raison: "ouvert", resumeHoraires };
  }
  return { ouvert: false, raison: "hors_horaires", resumeHoraires };
}
