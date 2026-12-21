export type Role = "SUPER_ADMIN" | "ADMIN_RESTAURANT" | "SERVEUR" | "CUISINE" | "CAISSIER";

export type Profil = {
  id: string;
  user_id: string;
  nom_complet: string;
  role: Role;
  restaurant_id: string | null;
  actif: boolean;
  created_at: string;
};

export const LIBELLE_ROLE: Record<Role, string> = {
  SUPER_ADMIN: "Super administrateur",
  ADMIN_RESTAURANT: "Administrateur du restaurant",
  SERVEUR: "Serveur",
  CUISINE: "Cuisine",
  CAISSIER: "Caissier",
};

export type RoleEquipe = "CUISINE" | "SERVEUR" | "CAISSIER";

export const ROLES_EQUIPE_ASSIGNABLES: RoleEquipe[] = ["CUISINE", "SERVEUR", "CAISSIER"];

export const ROLES_EMPLOYE: Role[] = ["ADMIN_RESTAURANT", "SERVEUR", "CUISINE", "CAISSIER"];

export const MESSAGE_COMPTE_BLOQUE = "Compte en attente de validation ou désactivé par le gérant.";

export type Espace = "/plateforme" | "/admin" | "/serveur" | "/cuisine" | "/caisse" | "/qr";

/** Page d'accueil de chaque rôle après connexion. */
export const ACCUEIL_PAR_ROLE: Record<Role, Espace> = {
  SUPER_ADMIN: "/plateforme",
  ADMIN_RESTAURANT: "/admin",
  SERVEUR: "/serveur",
  CUISINE: "/cuisine",
  CAISSIER: "/caisse",
};

const ACCES: Record<Espace, Role[]> = {
  "/plateforme": ["SUPER_ADMIN"],
  "/admin": ["SUPER_ADMIN", "ADMIN_RESTAURANT"],
  "/serveur": ["SUPER_ADMIN", "ADMIN_RESTAURANT", "SERVEUR"],
  "/cuisine": ["SUPER_ADMIN", "ADMIN_RESTAURANT", "CUISINE"],
  "/caisse": ["SUPER_ADMIN", "ADMIN_RESTAURANT", "CAISSIER"],
  "/qr": ["ADMIN_RESTAURANT"],
};

export function normaliserEspace(chemin: string): Espace | null {
  const propre = chemin.length > 1 ? chemin.replace(/\/+$/, "") : chemin;
  return propre in ACCES ? (propre as Espace) : null;
}

export function peutAcceder(role: Role, espace: string): boolean {
  const cible = normaliserEspace(espace);
  if (!cible) return false;
  return ACCES[cible].includes(role);
}
