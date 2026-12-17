import type { Commande, LigneCommande } from "./menu";

const CLE_FILE = "qr_admin_file_attente_v1";
const CLE_CACHE_COMMANDES = "qr_admin_cache_commandes_v1";
const CLE_CACHE_LIGNES = "qr_admin_cache_lignes_v1";

export type ChampsMaj = Partial<
  Pick<Commande, "statut" | "statut_paiement" | "servie_at" | "numero_table" | "montant_paye_fdj">
>;

export type OperationEnAttente = {
  commandeId: string;
  champs: ChampsMaj;
  horodatage: number;
};

function lire<T>(cle: string, defaut: T): T {
  if (typeof window === "undefined") return defaut;
  try {
    const brut = window.localStorage.getItem(cle);
    return brut ? (JSON.parse(brut) as T) : defaut;
  } catch {
    return defaut;
  }
}

function ecrire(cle: string, valeur: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    /* stockage indisponible */
  }
}

export function lireFile(): OperationEnAttente[] {
  return lire<OperationEnAttente[]>(CLE_FILE, []);
}

export function ecrireFile(file: OperationEnAttente[]) {
  ecrire(CLE_FILE, file);
}

/**
 * Empile une modification. Les champs d'une même commande sont fusionnés
 * afin d'éviter les doublons et les écritures contradictoires.
 */
export function empiler(commandeId: string, champs: ChampsMaj): OperationEnAttente[] {
  const file = lireFile();
  const existante = file.find((op) => op.commandeId === commandeId);
  const suivante = existante
    ? file.map((op) =>
        op.commandeId === commandeId
          ? { ...op, champs: { ...op.champs, ...champs }, horodatage: Date.now() }
          : op,
      )
    : [...file, { commandeId, champs, horodatage: Date.now() }];
  ecrireFile(suivante);
  return suivante;
}

export function viderFile() {
  ecrireFile([]);
}

export function lireCacheCommandes(): Commande[] {
  return lire<Commande[]>(CLE_CACHE_COMMANDES, []);
}

export function ecrireCacheCommandes(commandes: Commande[]) {
  ecrire(CLE_CACHE_COMMANDES, commandes.slice(0, 200));
}

export function lireCacheLignes(): Record<string, LigneCommande[]> {
  return lire<Record<string, LigneCommande[]>>(CLE_CACHE_LIGNES, {});
}

export function ecrireCacheLignes(lignes: Record<string, LigneCommande[]>) {
  ecrire(CLE_CACHE_LIGNES, lignes);
}
