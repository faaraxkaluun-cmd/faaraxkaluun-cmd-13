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
};

export type ModePaiement = "dmoney" | "waafi" | "especes";
export type StatutPaiement = "en_attente" | "paye" | "echoue";
export type StatutCommande = "nouvelle" | "en_preparation" | "prete" | "servie" | "annulee";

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
};

export type TypeCommande = "sur_place" | "retrait" | "livraison";

/** « Table 5 », « À emporter » ou « Livraison » selon le type de commande. */
export function libelleTable(c: Pick<Commande, "numero_table" | "type_commande">): string {
  if (c.type_commande === "livraison") return "Livraison";
  if (c.type_commande === "retrait") return "À emporter";
  return `Table ${c.numero_table}`;
}

export type Restaurant = {
  id: string;
  nom: string;
  slug: string;
  logo_url: string | null;
  telephone: string | null;
  adresse: string | null;
  statut_abonnement: string;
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
  especes: "Espèces",
};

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

/** Génère un jeton secret (192 bits) utilisé pour authentifier le suivi d'une commande anonyme. */
export function genererJetonSuivi(): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}
