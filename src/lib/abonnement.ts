export const STATUTS_ABONNEMENT = ["essai", "actif", "suspendu"] as const;

export const LIBELLE_ABONNEMENT: Record<string, string> = {
  essai: "Période d'essai",
  actif: "Abonnement actif",
  suspendu: "Suspendu",
  expire: "Expiré",
};

export const FORMULES = [
  {
    nom: "Essai",
    prix: "Gratuit",
    duree: "14 jours",
    points: ["Menu QR illimité", "Commandes en temps réel", "Jusqu'à 3 employés"],
  },
  {
    nom: "Pro",
    prix: "15 000 FDJ",
    duree: "par mois",
    points: ["Tout l'essai", "Employés illimités", "Cuisine, salle et caisse", "Reçus D-Money"],
  },
  {
    nom: "Multi-sites",
    prix: "Sur devis",
    duree: "",
    points: ["Plusieurs restaurants", "Accompagnement dédié", "Formation du personnel"],
  },
];

export function slugifier(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
