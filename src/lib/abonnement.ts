export const STATUTS_ABONNEMENT = ["essai", "actif", "suspendu", "expire"] as const;

export type StatutAbonnement = (typeof STATUTS_ABONNEMENT)[number];
export type Forfait = "essai" | "essentiel" | "pro";
export type ForfaitPayant = "essentiel" | "pro";
export type CycleAbonnement = "mensuel" | "annuel";
export type StatutDemandeAbonnement = "en_attente" | "validee" | "refusee";

export const WHATSAPP_DALBO_QR = "25377121928";
export const WHATSAPP_DALBO_QR_AFFICHE = "+253 77 12 19 28";
export const NUMERO_PAIEMENT_DALBO_QR = "77 12 19 28";
export const DUREE_ESSAI_JOURS = 14;

export const LIBELLE_ABONNEMENT: Record<string, string> = {
  essai: "Période d'essai",
  actif: "Actif",
  suspendu: "Suspendu",
  expire: "Expiré",
};

export const LIBELLE_FORFAIT: Record<string, string> = {
  essai: "Essai gratuit",
  essentiel: "Essentiel",
  pro: "Pro",
};

export const LIBELLE_CYCLE: Record<string, string> = {
  mensuel: "Mensuel",
  annuel: "Annuel",
};

export const LIBELLE_STATUT_DEMANDE: Record<string, string> = {
  en_attente: "En attente",
  validee: "Validée",
  refusee: "Refusée",
};

export type TarifForfait = {
  id: ForfaitPayant;
  nom: string;
  sousTitre: string;
  prixMensuel: number;
  prixAnnuel: number;
  economieAnnuelle: number;
  badgeAnnuel: string;
  points: string[];
  recommande?: boolean;
};

export const TARIFS_FORFAITS: Record<ForfaitPayant, TarifForfait> = {
  essentiel: {
    id: "essentiel",
    nom: "Essentiel",
    sousTitre: "Tout pour digitaliser votre salle et encaisser rapidement.",
    prixMensuel: 5000,
    prixAnnuel: 50000,
    economieAnnuelle: 10000,
    badgeAnnuel: "2 mois offerts — économisez 10 000 FDJ",
    points: [
      "Menu QR illimité & carte imprimable PDF",
      "Commandes à table en temps réel avec alertes",
      "Écran cuisine, service en salle et caisse",
      "Tickets thermiques 58mm / 80mm / PDF",
      "Paiements D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay & espèces",
      "Appels serveur en temps réel & stock portions",
    ],
  },
  pro: {
    id: "pro",
    nom: "Pro",
    sousTitre: "Pour piloter vos ventes, fidéliser et vendre en ligne.",
    prixMensuel: 8000,
    prixAnnuel: 80000,
    economieAnnuelle: 16000,
    badgeAnnuel: "2 mois offerts — économisez 16 000 FDJ",
    recommande: true,
    points: [
      "Tout le forfait Essentiel inclus",
      "Rapports financiers & export Excel (CSV) / PDF",
      "Division de l'addition & changement de table",
      "Codes promo & programme de fidélité par téléphone",
      "Boutique en ligne (à emporter & livraison)",
      "Options/suppléments, horaires auto & mode hors-ligne",
    ],
  },
};

export const FORMULES = [
  {
    id: "essai" as Forfait,
    nom: "Essai",
    prix: "Gratuit",
    duree: `${DUREE_ESSAI_JOURS} jours`,
    badge: "Sans engagement",
    sousTitre: "Testez Dalbo QR en conditions réelles avant de vous abonner.",
    points: [
      `Accès complet pendant ${DUREE_ESSAI_JOURS} jours`,
      "Menu QR illimité & QR codes par table",
      "Commandes à table, cuisine, salle et caisse",
      "Paiements D-Money, Waafi & espèces",
    ],
  },
  {
    id: "essentiel" as Forfait,
    nom: TARIFS_FORFAITS.essentiel.nom,
    prix: "5 000 FDJ",
    duree: "/ mois",
    sousTitre: TARIFS_FORFAITS.essentiel.sousTitre,
    points: TARIFS_FORFAITS.essentiel.points,
  },
  {
    id: "pro" as Forfait,
    nom: TARIFS_FORFAITS.pro.nom,
    prix: "8 000 FDJ",
    duree: "/ mois",
    badge: "Recommandé",
    sousTitre: TARIFS_FORFAITS.pro.sousTitre,
    points: TARIFS_FORFAITS.pro.points,
  },
];

export function calculerMontantAbonnement(forfait: ForfaitPayant, cycle: CycleAbonnement): number {
  const tarif = TARIFS_FORFAITS[forfait];
  return cycle === "annuel" ? tarif.prixAnnuel : tarif.prixMensuel;
}

export function formaterDateExpiration(iso: string | null | undefined): string {
  if (!iso) return "Non définie";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Non définie";
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function construireLienWhatsAppAbonnement(params: {
  restaurantNom: string;
  restaurantSlug: string;
  forfait: ForfaitPayant;
  cycle: CycleAbonnement;
  montantFdj: number;
  modePaiementLibelle: string;
  referencePaiement?: string | null;
  telephonePaiement?: string | null;
}): string {
  const lignes = [
    "Bonjour Dalbo QR,",
    "",
    "Je souhaite activer mon abonnement :",
    `• Restaurant : ${params.restaurantNom} (${params.restaurantSlug})`,
    `• Forfait : ${LIBELLE_FORFAIT[params.forfait] ?? params.forfait}`,
    `• Cycle : ${LIBELLE_CYCLE[params.cycle] ?? params.cycle}`,
    `• Montant : ${params.montantFdj.toLocaleString("fr-FR").replace(/\u202f/g, " ")} FDJ`,
    `• Mode de paiement : ${params.modePaiementLibelle}`,
    `• Référence de transaction : ${params.referencePaiement?.trim() || "Non renseignée"}`,
  ];
  if (params.telephonePaiement?.trim()) {
    lignes.push(`• Téléphone du payeur : ${params.telephonePaiement.trim()}`);
  }
  lignes.push(
    "",
    "Je joins la capture d'écran du reçu de paiement ci-dessous pour validation. Merci !",
  );
  return `https://wa.me/${WHATSAPP_DALBO_QR}?text=${encodeURIComponent(lignes.join("\n"))}`;
}

export function construireLienWhatsAppContact(
  telephone: string | null | undefined,
  message: string,
): string | null {
  const digits = (telephone ?? "").replace(/\D+/g, "");
  if (!digits) return null;
  const intl =
    digits.startsWith("253") && digits.length >= 11
      ? digits
      : digits.length === 8
        ? `253${digits}`
        : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

export function slugifier(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
