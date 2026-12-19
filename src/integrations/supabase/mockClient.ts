// In-memory / local storage mock Supabase client for standalone preview & development
import {
  calculerRemiseFdj,
  normaliserOptionsChoisies,
  normaliserOptionsConfig,
  normaliserTelephoneClient,
  supplementOptionsFdj,
  type ComptesPaiementConfig,
  type GroupeOptionPlat,
  type ModePaiement,
  type OptionChoisie,
  type TypeRemise,
} from "@/lib/menu";

export interface MockCategory {
  id: string;
  nom: string;
  description: string | null;
  ordre: number;
  restaurant_id: string;
  created_at: string;
}

export interface MockPlat {
  id: string;
  restaurant_id: string;
  categorie_id: string;
  nom: string;
  description: string | null;
  prix_fdj: number;
  image_url: string | null;
  disponible: boolean;
  ordre: number;
  options_config?: GroupeOptionPlat[];
  stock_portions?: number | null;
  created_at: string;
}

export interface MockAppelServeur {
  id: string;
  restaurant_id: string;
  numero_table: number;
  type: "serveur" | "addition";
  statut: "en_attente" | "traite";
  note: string | null;
  created_at: string;
  traite_at: string | null;
}

export interface MockCommande {
  id: string;
  restaurant_id: string;
  numero: number;
  numero_table: number;
  total_fdj: number;
  mode_paiement: ModePaiement;
  statut_paiement: "en_attente" | "paye" | "echoue";
  statut: "nouvelle" | "en_preparation" | "prete" | "servie" | "annulee";
  note: string | null;
  created_at: string;
  servie_at: string | null;
  type_commande: "sur_place" | "retrait" | "livraison";
  frais_livraison_fdj: number;
  nom_client: string | null;
  telephone_client: string | null;
  adresse_livraison: string | null;
  reference_paiement: string | null;
  telephone_paiement: string | null;
  paiement_verifie_at: string | null;
  montant_paye_fdj: number;
  code_promo_utilise: string | null;
  remise_fdj: number;
  fidelite_utilisee: boolean;
}

export interface MockPaiementAddition {
  id: string;
  commande_id: string;
  restaurant_id: string;
  montant_fdj: number;
  mode_paiement: ModePaiement;
  reference: string | null;
  payeur_label: string | null;
  created_at: string;
}

export interface MockCodePromo {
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
}

export interface MockFideliteClient {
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
}

export interface MockLigneCommande {
  id: string;
  commande_id: string;
  restaurant_id: string;
  plat_id: string | null;
  nom_plat: string;
  quantite: number;
  prix_unitaire_fdj: number;
  options_choisies?: OptionChoisie[];
  created_at: string;
}

export interface MockOffre {
  id: string;
  restaurant_id: string;
  titre: string;
  description: string | null;
  badge: string;
  date_debut: string;
  date_fin: string;
  actif: boolean;
  created_at: string;
}

export interface MockPaiement {
  id: string;
  commande_id: string;
  restaurant_id: string;
  fournisseur: string;
  reference: string;
  telephone: string | null;
  montant_fdj: number;
  statut: string;
  message: string | null;
  created_at: string;
}

export interface MockUser {
  id: string;
  email: string;
  password?: string | undefined;
  user_metadata: { nom_complet?: string };
  app_metadata: Record<string, unknown>;
  aud: string;
  created_at: string;
  last_sign_in_at?: string | null;
  identities?: Array<{ id: string }>;
}

const DEFAULT_CATEGORIES: MockCategory[] = [
  {
    id: "11111111-1111-1111-1111-111111111101",
    nom: "Entrées",
    description: "Pour bien commencer",
    ordre: 1,
    restaurant_id: "rest-1",
    created_at: new Date().toISOString(),
  },
  {
    id: "11111111-1111-1111-1111-111111111102",
    nom: "Plats principaux",
    description: "Spécialités de la maison",
    ordre: 2,
    restaurant_id: "rest-1",
    created_at: new Date().toISOString(),
  },
  {
    id: "11111111-1111-1111-1111-111111111103",
    nom: "Grillades & Poissons",
    description: "Du grill et de la mer Rouge",
    ordre: 3,
    restaurant_id: "rest-1",
    created_at: new Date().toISOString(),
  },
  {
    id: "11111111-1111-1111-1111-111111111104",
    nom: "Desserts",
    description: "Douceurs maison",
    ordre: 4,
    restaurant_id: "rest-1",
    created_at: new Date().toISOString(),
  },
  {
    id: "11111111-1111-1111-1111-111111111105",
    nom: "Boissons",
    description: "Fraîcheur et chaleur",
    ordre: 5,
    restaurant_id: "rest-1",
    created_at: new Date().toISOString(),
  },
];

const DEFAULT_PLATS: MockPlat[] = [
  {
    id: "p-1",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111101",
    nom: "Sambousa viande",
    description: "Croustillants farcis à la viande épicée (4 pièces)",
    prix_fdj: 600,
    image_url: "/src/assets/images/dish_sambousa_1797461105661.jpg",
    disponible: true,
    ordre: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-2",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111101",
    nom: "Salade Djiboutienne",
    description: "Tomates, oignons, citron vert et coriandre",
    prix_fdj: 500,
    image_url: null,
    disponible: true,
    ordre: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-3",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111101",
    nom: "Soupe de lentilles",
    description: "Lentilles corail, cumin et pain frais",
    prix_fdj: 450,
    image_url: null,
    disponible: true,
    ordre: 3,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-4",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111102",
    nom: "Skoudehkaris",
    description: "Riz épicé au mouton, plat national",
    prix_fdj: 1800,
    image_url: "/src/assets/images/dish_skoudehkaris_1797461103758.jpg",
    disponible: true,
    ordre: 1,
    options_config: [
      {
        id: "grp-taille-skoudeh",
        nom: "Portion",
        type: "unique",
        obligatoire: true,
        choix: [
          { id: "ch-normale", nom: "Normale", prix_supplement_fdj: 0 },
          { id: "ch-grande", nom: "Grande portion", prix_supplement_fdj: 500 },
        ],
      },
      {
        id: "grp-supp-skoudeh",
        nom: "Suppléments",
        type: "multiple",
        obligatoire: false,
        choix: [
          { id: "ch-viande", nom: "Double viande", prix_supplement_fdj: 600 },
          { id: "ch-piment", nom: "Sauce pimentée maison", prix_supplement_fdj: 150 },
        ],
      },
    ],
    created_at: new Date().toISOString(),
  },
  {
    id: "p-5",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111102",
    nom: "Riz au poulet",
    description: "Riz basmati parfumé et poulet mariné",
    prix_fdj: 1500,
    image_url: null,
    disponible: true,
    ordre: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-6",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111102",
    nom: "Maraq de chèvre",
    description: "Ragoût mijoté aux épices et légumes",
    prix_fdj: 2000,
    image_url: null,
    disponible: true,
    ordre: 3,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-7",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111102",
    nom: "Pâtes à la sauce viande",
    description: "Recette afro-italienne de Djibouti",
    prix_fdj: 1200,
    image_url: null,
    disponible: true,
    ordre: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-8",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111103",
    nom: "Poisson Yemeni",
    description: "Poisson entier au four, sauce épicée",
    prix_fdj: 2500,
    image_url: "/src/assets/images/dish_poisson_yemeni_1797461107107.jpg",
    disponible: true,
    ordre: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-9",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111103",
    nom: "Brochettes de bœuf",
    description: "Servies avec frites et salade",
    prix_fdj: 1700,
    image_url: "/src/assets/images/dish_brochettes_boeuf_1797461105168.jpg",
    disponible: true,
    ordre: 2,
    options_config: [
      {
        id: "grp-cuisson",
        nom: "Cuisson",
        type: "unique",
        obligatoire: true,
        choix: [
          { id: "ch-apoint", nom: "À point", prix_supplement_fdj: 0 },
          { id: "ch-biencuite", nom: "Bien cuite", prix_supplement_fdj: 0 },
        ],
      },
      {
        id: "grp-accomp",
        nom: "Accompagnement extra",
        type: "multiple",
        obligatoire: false,
        choix: [
          { id: "ch-riz", nom: "Riz parfumé", prix_supplement_fdj: 250 },
          { id: "ch-fromage", nom: "Sauce fromage", prix_supplement_fdj: 200 },
        ],
      },
    ],
    created_at: new Date().toISOString(),
  },
  {
    id: "p-10",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111103",
    nom: "Langouste grillée",
    description: "Selon arrivage, beurre à l'ail",
    prix_fdj: 4500,
    image_url: "/src/assets/images/dish_langouste_grillee_1797461106808.jpg",
    disponible: true,
    ordre: 3,
    stock_portions: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-11",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111104",
    nom: "Halwa",
    description: "Confiserie traditionnelle à la cardamome",
    prix_fdj: 400,
    image_url: null,
    disponible: true,
    ordre: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-12",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111104",
    nom: "Salade de fruits",
    description: "Mangue, papaye, banane",
    prix_fdj: 500,
    image_url: null,
    disponible: true,
    ordre: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-13",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111105",
    nom: "Thé Shaah",
    description: "Thé aux épices et lait",
    prix_fdj: 200,
    image_url: null,
    disponible: true,
    ordre: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-14",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111105",
    nom: "Jus de mangue frais",
    description: "Pressé minute",
    prix_fdj: 600,
    image_url: "/src/assets/images/dish_jus_mangue_1797461104661.jpg",
    disponible: true,
    ordre: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-15",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111105",
    nom: "Eau minérale 1L",
    description: "Bien fraîche",
    prix_fdj: 250,
    image_url: null,
    disponible: true,
    ordre: 3,
    created_at: new Date().toISOString(),
  },
  {
    id: "p-16",
    restaurant_id: "rest-1",
    categorie_id: "11111111-1111-1111-1111-111111111105",
    nom: "Café djiboutien",
    description: "Café épicé au gingembre",
    prix_fdj: 300,
    image_url: null,
    disponible: true,
    ordre: 4,
    created_at: new Date().toISOString(),
  },
];

const now = Date.now();
const DEFAULT_COMMANDES: MockCommande[] = [
  {
    id: "cmd-1",
    restaurant_id: "rest-1",
    numero: 1,
    numero_table: 4,
    total_fdj: 2400,
    mode_paiement: "dmoney",
    statut_paiement: "paye",
    statut: "nouvelle",
    note: null,
    created_at: new Date(now - 1000 * 60 * 5).toISOString(),
    servie_at: null,
    type_commande: "sur_place",
    frais_livraison_fdj: 0,
    nom_client: null,
    telephone_client: null,
    adresse_livraison: null,
    reference_paiement: "DM8F3K2Q",
    telephone_paiement: "77 12 34 56",
    paiement_verifie_at: new Date(now - 1000 * 60 * 4).toISOString(),
    montant_paye_fdj: 2400,
    code_promo_utilise: null,
    remise_fdj: 0,
    fidelite_utilisee: false,
  },
  {
    id: "cmd-2",
    restaurant_id: "rest-1",
    numero: 2,
    numero_table: 7,
    total_fdj: 1700,
    mode_paiement: "waafi",
    statut_paiement: "paye",
    statut: "en_preparation",
    note: null,
    created_at: new Date(now - 1000 * 60 * 14).toISOString(),
    servie_at: null,
    type_commande: "sur_place",
    frais_livraison_fdj: 0,
    nom_client: null,
    telephone_client: null,
    adresse_livraison: null,
    reference_paiement: null,
    telephone_paiement: null,
    paiement_verifie_at: null,
    montant_paye_fdj: 1700,
    code_promo_utilise: null,
    remise_fdj: 0,
    fidelite_utilisee: false,
  },
  {
    id: "cmd-3",
    restaurant_id: "rest-1",
    numero: 3,
    numero_table: 2,
    total_fdj: 1150,
    mode_paiement: "especes",
    statut_paiement: "en_attente",
    statut: "servie",
    note: null,
    created_at: new Date(now - 1000 * 60 * 35).toISOString(),
    servie_at: new Date(now - 1000 * 60 * 10).toISOString(),
    type_commande: "sur_place",
    frais_livraison_fdj: 0,
    nom_client: null,
    telephone_client: null,
    adresse_livraison: null,
    reference_paiement: null,
    telephone_paiement: null,
    paiement_verifie_at: null,
    montant_paye_fdj: 0,
    code_promo_utilise: null,
    remise_fdj: 0,
    fidelite_utilisee: false,
  },
];

const DEFAULT_LIGNES: MockLigneCommande[] = [
  {
    id: "l-1",
    commande_id: "cmd-1",
    restaurant_id: "rest-1",
    plat_id: "p-4",
    nom_plat: "Skoudehkaris",
    quantite: 1,
    prix_unitaire_fdj: 1800,
    options_choisies: [{ groupe: "Portion", nom: "Normale", prix_supplement_fdj: 0 }],
    created_at: new Date(now - 1000 * 60 * 5).toISOString(),
  },
  {
    id: "l-2",
    commande_id: "cmd-1",
    restaurant_id: "rest-1",
    plat_id: "p-14",
    nom_plat: "Jus de mangue frais",
    quantite: 1,
    prix_unitaire_fdj: 600,
    options_choisies: [],
    created_at: new Date(now - 1000 * 60 * 5).toISOString(),
  },
  {
    id: "l-3",
    commande_id: "cmd-2",
    restaurant_id: "rest-1",
    plat_id: "p-9",
    nom_plat: "Brochettes de bœuf",
    quantite: 1,
    prix_unitaire_fdj: 1700,
    options_choisies: [{ groupe: "Cuisson", nom: "À point", prix_supplement_fdj: 0 }],
    created_at: new Date(now - 1000 * 60 * 14).toISOString(),
  },
  {
    id: "l-4",
    commande_id: "cmd-3",
    restaurant_id: "rest-1",
    plat_id: "p-1",
    nom_plat: "Sambousa viande",
    quantite: 1,
    prix_unitaire_fdj: 600,
    created_at: new Date(now - 1000 * 60 * 35).toISOString(),
  },
  {
    id: "l-5",
    commande_id: "cmd-3",
    restaurant_id: "rest-1",
    plat_id: "p-16",
    nom_plat: "Café djiboutien",
    quantite: 1,
    prix_unitaire_fdj: 300,
    created_at: new Date(now - 1000 * 60 * 35).toISOString(),
  },
  {
    id: "l-6",
    commande_id: "cmd-3",
    restaurant_id: "rest-1",
    plat_id: "p-15",
    nom_plat: "Eau minérale 1L",
    quantite: 1,
    prix_unitaire_fdj: 250,
    created_at: new Date(now - 1000 * 60 * 35).toISOString(),
  },
];

const todayIso = new Date().toISOString().slice(0, 10);
const nextMonthIso = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().slice(0, 10);

const DEFAULT_OFFRES: MockOffre[] = [
  {
    id: "off-1",
    restaurant_id: "rest-1",
    titre: "Thé Shaah offert pour toute grillade",
    description: "Valable tous les jours sur place et à emporter.",
    badge: "Offert",
    date_debut: todayIso,
    date_fin: nextMonthIso,
    actif: true,
    created_at: new Date().toISOString(),
  },
];

const DEFAULT_USERS: MockUser[] = [
  {
    id: "demo-user-id",
    email: "admin@chezberlula.dj",
    user_metadata: { nom_complet: "Administrateur Ber-Lula" },
    app_metadata: {},
    aud: "authenticated",
    created_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    identities: [{ id: "demo-identity" }],
  },
];

const DEFAULT_CODES_PROMO: MockCodePromo[] = [
  {
    id: "promo-1",
    restaurant_id: "rest-1",
    code: "BIENVENUE10",
    type_remise: "pourcentage",
    valeur_remise: 10,
    minimum_commande_fdj: 1000,
    date_fin: nextMonthIso,
    max_utilisations: null,
    utilisations_actuelles: 0,
    actif: true,
    created_at: new Date().toISOString(),
  },
];

const DEFAULT_FIDELITE_CLIENTS: MockFideliteClient[] = [
  {
    id: "fid-1",
    restaurant_id: "rest-1",
    telephone: "77123456",
    nb_commandes: 5,
    total_depense_fdj: 9200,
    recompenses_disponibles: 1,
    recompenses_utilisees: 0,
    derniere_commande_at: new Date(now - 1000 * 60 * 60 * 20).toISOString(),
    created_at: new Date(now - 1000 * 60 * 60 * 24 * 10).toISOString(),
    updated_at: new Date(now - 1000 * 60 * 60 * 20).toISOString(),
  },
];

type TableData = {
  categories: MockCategory[];
  plats: MockPlat[];
  commandes: MockCommande[];
  lignes_commande: MockLigneCommande[];
  offres: MockOffre[];
  paiements: MockPaiement[];
  paiements_addition: MockPaiementAddition[];
  codes_promo: MockCodePromo[];
  fidelite_clients: MockFideliteClient[];
  appels_serveur: MockAppelServeur[];
  profiles: Array<{
    id: string;
    user_id: string;
    nom_complet: string;
    role: string;
    restaurant_id: string | null;
    actif: boolean;
    created_at: string;
    updated_at: string;
  }>;
  restaurants: Array<{
    id: string;
    nom: string;
    slug: string;
    description: string | null;
    logo_url: string | null;
    photo_url: string | null;
    horaires: string | null;
    horaires_auto: boolean;
    heure_ouverture: string | null;
    heure_fermeture: string | null;
    jours_fermes: number[];
    telephone: string | null;
    adresse: string | null;
    statut_abonnement: string;
    forfait: string;
    cycle_abonnement: string | null;
    abonnement_expire_le: string | null;
    boutique_active: boolean;
    livraison_active: boolean;
    frais_livraison_fdj: number;
    fidelite_active: boolean;
    fidelite_seuil_commandes: number;
    fidelite_type_remise: TypeRemise;
    fidelite_valeur_remise: number;
    comptes_paiement: ComptesPaiementConfig;
    created_at: string;
    updated_at: string;
  }>;
  [key: string]: unknown[];
};

const STORAGE_KEY = "speedy_menu_mock_db";
const USER_STORAGE_KEY = "speedy_menu_mock_user_id";
const STORAGE_FILES_KEY = "speedy_menu_mock_files";

class MockDatabase {
  private data: TableData;
  private users: MockUser[] = [...DEFAULT_USERS];
  private activeUserId: string | null = "demo-user-id";
  private storageFiles: Map<string, string> = new Map();
  private channelListeners: Map<
    string,
    Array<{
      event: string;
      table: string;
      callback: (payload: { eventType: string; new: unknown; old: unknown }) => void;
    }>
  > = new Map();
  private authListeners: Set<
    (event: string, session: { access_token: string; user: MockUser } | null) => void
  > = new Set();

  constructor() {
    this.data = {
      categories: [...DEFAULT_CATEGORIES],
      plats: [...DEFAULT_PLATS],
      commandes: [...DEFAULT_COMMANDES],
      lignes_commande: [...DEFAULT_LIGNES],
      offres: [...DEFAULT_OFFRES],
      paiements: [],
      paiements_addition: [],
      codes_promo: [...DEFAULT_CODES_PROMO],
      fidelite_clients: [...DEFAULT_FIDELITE_CLIENTS],
      demandes_abonnement: [],
      appels_serveur: [],
      profiles: [
        {
          id: "prof-1",
          user_id: "demo-user-id",
          nom_complet: "Administrateur Ber-Lula",
          role: "SUPER_ADMIN",
          restaurant_id: "rest-1",
          actif: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ],
      restaurants: [
        {
          id: "rest-1",
          nom: "Chez Ber-Lula",
          slug: "chez-ber-lula",
          description:
            "Cuisine djiboutienne authentique, grillades au feu de bois et poissons frais de la mer Rouge.",
          logo_url: null,
          photo_url: null,
          horaires: "Tous les jours, 11 h – 23 h",
          horaires_auto: false,
          heure_ouverture: "11:00",
          heure_fermeture: "23:00",
          jours_fermes: [],
          telephone: "+253 21 35 00 00",
          adresse: "Place Menelik, Djibouti",
          statut_abonnement: "actif",
          forfait: "pro",
          cycle_abonnement: "mensuel",
          abonnement_expire_le: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
          boutique_active: true,
          livraison_active: true,
          frais_livraison_fdj: 500,
          fidelite_active: true,
          fidelite_seuil_commandes: 5,
          fidelite_type_remise: "pourcentage",
          fidelite_valeur_remise: 10,
          comptes_paiement: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ],
    };
    this.loadFromStorage();
  }

  private loadFromStorage() {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<TableData> & { users?: MockUser[] };
        if (parsed.categories?.length) this.data.categories = parsed.categories;
        if (parsed.plats?.length) {
          const defaultImages = new Map(
            DEFAULT_PLATS.filter((d) => d.image_url).map((d) => [d.id, d.image_url]),
          );
          const defaultOptions = new Map(
            DEFAULT_PLATS.filter((d) => d.options_config?.length).map((d) => [
              d.id,
              d.options_config,
            ]),
          );
          const defaultStocks = new Map(
            DEFAULT_PLATS.filter((d) => d.stock_portions !== undefined).map((d) => [
              d.id,
              d.stock_portions,
            ]),
          );
          this.data.plats = parsed.plats.map((p) => ({
            ...p,
            image_url:
              !p.image_url && defaultImages.has(p.id)
                ? (defaultImages.get(p.id) ?? null)
                : p.image_url,
            options_config:
              p.options_config !== undefined ? p.options_config : (defaultOptions.get(p.id) ?? []),
            stock_portions:
              p.stock_portions !== undefined ? p.stock_portions : (defaultStocks.get(p.id) ?? null),
          }));
        }
        if (parsed.commandes?.length) {
          this.data.commandes = parsed.commandes.map((c) => ({
            ...c,
            montant_paye_fdj:
              c.montant_paye_fdj ?? (c.statut_paiement === "paye" ? c.total_fdj : 0),
            code_promo_utilise: c.code_promo_utilise ?? null,
            remise_fdj: c.remise_fdj ?? 0,
            fidelite_utilisee: c.fidelite_utilisee ?? false,
          }));
        }
        if (parsed.lignes_commande?.length) {
          const defaultLignesOpts = new Map(
            DEFAULT_LIGNES.filter((l) => l.options_choisies?.length).map((l) => [
              l.id,
              l.options_choisies,
            ]),
          );
          this.data.lignes_commande = parsed.lignes_commande.map((l) => ({
            ...l,
            options_choisies:
              l.options_choisies !== undefined
                ? l.options_choisies
                : (defaultLignesOpts.get(l.id) ?? []),
          }));
        }
        if (parsed.offres) this.data.offres = parsed.offres;
        if (parsed.paiements) this.data.paiements = parsed.paiements;
        if (parsed.paiements_addition) this.data.paiements_addition = parsed.paiements_addition;
        if (parsed.codes_promo) this.data.codes_promo = parsed.codes_promo;
        if (parsed.fidelite_clients) this.data.fidelite_clients = parsed.fidelite_clients;
        if (parsed.appels_serveur) this.data.appels_serveur = parsed.appels_serveur;
        if (parsed.profiles?.length) this.data.profiles = parsed.profiles;
        if (parsed.restaurants?.length) {
          this.data.restaurants = parsed.restaurants.map((r) => ({
            ...r,
            horaires_auto: r.horaires_auto ?? false,
            heure_ouverture: r.heure_ouverture ?? "11:00",
            heure_fermeture: r.heure_fermeture ?? "23:00",
            jours_fermes: Array.isArray(r.jours_fermes) ? r.jours_fermes : [],
            fidelite_active: r.fidelite_active ?? true,
            fidelite_seuil_commandes: r.fidelite_seuil_commandes ?? 5,
            fidelite_type_remise: r.fidelite_type_remise ?? "pourcentage",
            fidelite_valeur_remise: r.fidelite_valeur_remise ?? 10,
            comptes_paiement: r.comptes_paiement ?? {},
          }));
        }
        if (parsed.users?.length) this.users = parsed.users;
      }
      const savedUserId = window.localStorage.getItem(USER_STORAGE_KEY);
      if (savedUserId === "signed_out") {
        this.activeUserId = null;
      } else if (savedUserId) {
        this.activeUserId = savedUserId;
      }
      const filesRaw = window.localStorage.getItem(STORAGE_FILES_KEY);
      if (filesRaw) {
        const obj = JSON.parse(filesRaw) as Record<string, string>;
        for (const [k, v] of Object.entries(obj)) {
          this.storageFiles.set(k, v);
        }
      }
    } catch {
      // Ignore localStorage errors
    }
  }

  public saveToStorage() {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          categories: this.data.categories,
          plats: this.data.plats,
          commandes: this.data.commandes,
          lignes_commande: this.data.lignes_commande,
          offres: this.data.offres,
          paiements: this.data.paiements,
          paiements_addition: this.data.paiements_addition,
          codes_promo: this.data.codes_promo,
          fidelite_clients: this.data.fidelite_clients,
          appels_serveur: this.data.appels_serveur,
          profiles: this.data.profiles,
          restaurants: this.data.restaurants,
          users: this.users,
        }),
      );
    } catch {
      // Ignore
    }
  }

  public saveFile(key: string, dataUrl: string) {
    this.storageFiles.set(key, dataUrl);
    if (typeof window === "undefined") return;
    try {
      const obj = Object.fromEntries(this.storageFiles.entries());
      window.localStorage.setItem(STORAGE_FILES_KEY, JSON.stringify(obj));
    } catch {
      // Ignore quota errors
    }
  }

  public getFile(key: string): string | null {
    return this.storageFiles.get(key) ?? null;
  }

  public getUsers(): MockUser[] {
    return this.users;
  }

  public getActiveUser(): MockUser | null {
    if (!this.activeUserId) return null;
    return this.users.find((u) => u.id === this.activeUserId) ?? null;
  }

  public setActiveUserId(userId: string | null) {
    this.activeUserId = userId;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(USER_STORAGE_KEY, userId ?? "signed_out");
      } catch {
        // Ignore
      }
    }
    const user = this.getActiveUser();
    const session = user ? { access_token: `mock:${user.id}`, user } : null;
    this.authListeners.forEach((cb) => cb(user ? "SIGNED_IN" : "SIGNED_OUT", session));
  }

  public addAuthListener(
    cb: (event: string, session: { access_token: string; user: MockUser } | null) => void,
  ) {
    this.authListeners.add(cb);
    return () => {
      this.authListeners.delete(cb);
    };
  }

  public getTable<T>(name: string): T[] {
    if (!this.data[name]) {
      this.data[name] = [];
    }
    return this.data[name] as T[];
  }

  public broadcast(
    table: string,
    eventType: string,
    newRecord: unknown,
    oldRecord: unknown = null,
  ) {
    this.saveToStorage();
    this.channelListeners.forEach((listeners) => {
      listeners.forEach((listener) => {
        if (listener.table === table || listener.table === "*") {
          if (listener.event === "*" || listener.event === eventType) {
            try {
              listener.callback({
                eventType,
                new: newRecord,
                old: oldRecord,
              });
            } catch (err) {
              console.error("[Mock Supabase Realtime Error]", err);
            }
          }
        }
      });
    });
  }

  public addListener(
    channelName: string,
    event: string,
    table: string,
    callback: (payload: { eventType: string; new: unknown; old: unknown }) => void,
  ) {
    const list = this.channelListeners.get(channelName) ?? [];
    list.push({ event, table, callback });
    this.channelListeners.set(channelName, list);
  }

  public removeChannel(channelName: string) {
    this.channelListeners.delete(channelName);
  }
}

export const mockDb = new MockDatabase();

interface QueryFilter {
  field: string;
  op: "eq" | "neq" | "in" | "gte" | "lte";
  value: unknown;
}

interface QueryOrder {
  field: string;
  ascending: boolean;
}

function matchesFilters(record: Record<string, unknown>, filters: QueryFilter[]): boolean {
  for (const filter of filters) {
    const val = record[filter.field];
    if (filter.op === "eq" && val !== filter.value) {
      return false;
    }
    if (filter.op === "neq" && val === filter.value) {
      return false;
    }
    if (filter.op === "in") {
      const list = Array.isArray(filter.value) ? filter.value : [filter.value];
      if (!list.includes(val)) {
        return false;
      }
    }
    if (filter.op === "gte") {
      if (
        val === null ||
        val === undefined ||
        (val as string | number) < (filter.value as string | number)
      ) {
        return false;
      }
    }
    if (filter.op === "lte") {
      if (
        val === null ||
        val === undefined ||
        (val as string | number) > (filter.value as string | number)
      ) {
        return false;
      }
    }
  }
  return true;
}

function createMutationResult<T extends Record<string, unknown>>(
  items: T[],
  singleDefault: boolean,
  error: { message: string; code?: string } | null = null,
) {
  let wantSingle = singleDefault;

  const resolvePayload = () => ({
    data: error ? null : wantSingle ? (items[0] ?? null) : items,
    error,
  });

  const chain = {
    select(_columns = "*") {
      return chain;
    },
    single() {
      wantSingle = true;
      return chain;
    },
    maybeSingle() {
      wantSingle = true;
      return chain;
    },
    eq(_field: string, _value: unknown) {
      return chain;
    },
    then<
      TResult1 = { data: T[] | T | null; error: { message: string; code?: string } | null },
      TResult2 = never,
    >(
      onfulfilled?:
        | ((value: {
            data: T[] | T | null;
            error: { message: string; code?: string } | null;
          }) => TResult1 | PromiseLike<TResult1>)
        | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
    ): Promise<TResult1 | TResult2> {
      return Promise.resolve(resolvePayload()).then(onfulfilled, onrejected);
    },
  };

  return chain;
}

class MockQueryBuilder<
  T extends Record<string, unknown> = Record<string, unknown>,
> implements PromiseLike<{ data: T[] | T | null; error: null; count?: number }> {
  private tableName: string;
  private filters: QueryFilter[] = [];
  private orderClauses: QueryOrder[] = [];
  private limitCount?: number;
  private isSingle = false;
  private countMode?: string;
  private pendingUpdate?: Partial<T>;
  private pendingDelete = false;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(_columns = "*", options?: { count?: string; head?: boolean }) {
    if (options?.count) {
      this.countMode = options.count;
    }
    return this;
  }

  order(field: string, options?: { ascending?: boolean }) {
    this.orderClauses.push({
      field,
      ascending: options?.ascending ?? true,
    });
    return this;
  }

  eq(field: string, value: unknown) {
    this.filters.push({ field, op: "eq", value });
    return this;
  }

  neq(field: string, value: unknown) {
    this.filters.push({ field, op: "neq", value });
    return this;
  }

  in(field: string, values: unknown[]) {
    this.filters.push({ field, op: "in", value: values });
    return this;
  }

  gte(field: string, value: unknown) {
    this.filters.push({ field, op: "gte", value });
    return this;
  }

  lte(field: string, value: unknown) {
    this.filters.push({ field, op: "lte", value });
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  maybeSingle() {
    this.isSingle = true;
    return this;
  }

  insert(values: Partial<T> | Array<Partial<T>>) {
    const items = Array.isArray(values) ? values : [values];
    const table = mockDb.getTable<T>(this.tableName);
    const createdItems: T[] = [];

    if (this.tableName === "lignes_commande") {
      const commandes = mockDb.getTable<MockCommande & { jeton_suivi?: string }>("commandes");
      const plats = mockDb.getTable<MockPlat>("plats");
      for (const item of items) {
        const parent = commandes.find(
          (c) => c.id === item["commande_id"] && c.restaurant_id === item["restaurant_id"],
        );
        if (
          !parent ||
          parent.statut !== "nouvelle" ||
          parent.statut_paiement !== "en_attente" ||
          (parent.jeton_suivi && parent.jeton_suivi !== item["jeton_suivi"])
        ) {
          return createMutationResult<T>([], !Array.isArray(values), {
            message: "Commande fermée ou jeton de suivi invalide.",
          });
        }
        const plat = plats.find(
          (p) => p.id === item["plat_id"] && p.restaurant_id === item["restaurant_id"],
        );
        if (!plat || !plat.disponible || plat.stock_portions === 0) {
          return createMutationResult<T>([], !Array.isArray(values), {
            message: "Ce plat n'appartient pas au restaurant ou n'est pas disponible.",
          });
        }
        const quantite = Math.max(1, Math.round(Number(item["quantite"] ?? 1) || 1));
        if (
          plat.stock_portions !== null &&
          plat.stock_portions !== undefined &&
          quantite > plat.stock_portions
        ) {
          return createMutationResult<T>([], !Array.isArray(values), {
            message: `Stock insuffisant pour ${plat.nom} (${plat.stock_portions} restant(s)).`,
          });
        }
      }
    }

    items.forEach((item) => {
      const nowIso = new Date().toISOString();
      const defaults: Record<string, unknown> =
        this.tableName === "restaurants"
          ? {
              description: null,
              logo_url: null,
              photo_url: null,
              horaires: null,
              horaires_auto: false,
              heure_ouverture: "11:00",
              heure_fermeture: "23:00",
              jours_fermes: [],
              telephone: null,
              adresse: null,
              statut_abonnement: "essai",
              forfait: "essai",
              cycle_abonnement: null,
              abonnement_expire_le: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
              boutique_active: true,
              livraison_active: false,
              frais_livraison_fdj: 0,
              fidelite_active: false,
              fidelite_seuil_commandes: 5,
              fidelite_type_remise: "pourcentage",
              fidelite_valeur_remise: 10,
              comptes_paiement: {},
              updated_at: nowIso,
            }
          : this.tableName === "plats"
            ? {
                description: null,
                image_url: null,
                disponible: true,
                ordre: 0,
                options_config: [],
                stock_portions: null,
              }
            : this.tableName === "offres"
              ? {
                  description: null,
                  badge: "Offre",
                  actif: true,
                }
              : this.tableName === "appels_serveur"
                ? {
                    statut: "en_attente",
                    note: null,
                    traite_at: null,
                  }
                : this.tableName === "paiements_addition"
                  ? {
                      reference: null,
                      payeur_label: null,
                    }
                  : this.tableName === "codes_promo"
                    ? {
                        minimum_commande_fdj: 0,
                        date_fin: null,
                        max_utilisations: null,
                        utilisations_actuelles: 0,
                        actif: true,
                      }
                    : this.tableName === "fidelite_clients"
                      ? {
                          nb_commandes: 0,
                          total_depense_fdj: 0,
                          recompenses_disponibles: 0,
                          recompenses_utilisees: 0,
                          derniere_commande_at: null,
                          updated_at: nowIso,
                        }
                      : this.tableName === "demandes_abonnement"
                        ? {
                            statut: "en_attente",
                            reference_paiement: null,
                            telephone_paiement: null,
                            note_admin: null,
                            created_by: mockDb.getActiveUser()?.id ?? null,
                            traite_par: null,
                            traite_at: null,
                          }
                        : this.tableName === "commandes"
                          ? {
                              type_commande: "sur_place",
                              frais_livraison_fdj: 0,
                              nom_client: null,
                              telephone_client: null,
                              adresse_livraison: null,
                              reference_paiement: null,
                              telephone_paiement: null,
                              paiement_verifie_at: null,
                              servie_at: null,
                              note: null,
                              montant_paye_fdj: 0,
                              code_promo_utilise: null,
                              remise_fdj: 0,
                              fidelite_utilisee: false,
                            }
                          : {};

      const cleanItem = { ...item } as Record<string, unknown>;
      if (this.tableName === "codes_promo" && typeof cleanItem["code"] === "string") {
        cleanItem["code"] = cleanItem["code"].trim().toUpperCase();
      }
      if (this.tableName === "lignes_commande") {
        delete cleanItem["jeton_suivi"];
        const plats = mockDb.getTable<MockPlat>("plats");
        const plat = plats.find((p) => p.id === cleanItem["plat_id"]);
        const optionsDemandees = normaliserOptionsChoisies(cleanItem["options_choisies"]);
        if (plat) {
          const config = normaliserOptionsConfig(plat.options_config);
          const optionsValidees: OptionChoisie[] =
            config.length > 0
              ? optionsDemandees.map((opt) => {
                  const grp = config.find((g) => g.nom === opt.groupe);
                  const choix = grp?.choix.find((c) => c.nom === opt.nom);
                  return {
                    groupe: opt.groupe,
                    nom: opt.nom,
                    prix_supplement_fdj: choix
                      ? choix.prix_supplement_fdj
                      : opt.prix_supplement_fdj,
                  };
                })
              : optionsDemandees;
          cleanItem["nom_plat"] = plat.nom;
          cleanItem["options_choisies"] = optionsValidees;
          cleanItem["prix_unitaire_fdj"] = plat.prix_fdj + supplementOptionsFdj(optionsValidees);
        } else {
          cleanItem["options_choisies"] = optionsDemandees;
        }
      }

      const record = {
        id:
          (cleanItem["id"] as string) ||
          `mock-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        created_at: (cleanItem["created_at"] as string) || nowIso,
        ...defaults,
        ...cleanItem,
      } as unknown as T;

      if (
        this.tableName === "commandes" &&
        typeof (record as Record<string, unknown>)["numero"] !== "number"
      ) {
        const highestNum = (table as unknown as MockCommande[]).reduce(
          (max, c) => Math.max(max, c.numero || 0),
          0,
        );
        (record as unknown as MockCommande).numero = highestNum + 1;
      }

      table.push(record);
      createdItems.push(record);
      mockDb.broadcast(this.tableName, "INSERT", record);

      if (this.tableName === "commandes") {
        const cmd = record as unknown as MockCommande;
        if (cmd.code_promo_utilise) {
          const promos = mockDb.getTable<MockCodePromo>("codes_promo");
          const promo = promos.find(
            (p) =>
              p.restaurant_id === cmd.restaurant_id &&
              p.code.trim().toUpperCase() === cmd.code_promo_utilise!.trim().toUpperCase(),
          );
          if (promo) {
            const oldPromo = { ...promo };
            promo.utilisations_actuelles += 1;
            mockDb.broadcast("codes_promo", "UPDATE", { ...promo }, oldPromo);
          }
        }
        if (cmd.telephone_client) {
          const tel = normaliserTelephoneClient(cmd.telephone_client);
          const restos = mockDb.getTable<TableData["restaurants"][number]>("restaurants");
          const resto = restos.find((r) => r.id === cmd.restaurant_id);
          if (tel.length >= 6 && resto?.fidelite_active) {
            const seuil = Math.max(1, resto.fidelite_seuil_commandes || 5);
            const fidelites = mockDb.getTable<MockFideliteClient>("fidelite_clients");
            const existant = fidelites.find(
              (f) => f.restaurant_id === cmd.restaurant_id && f.telephone === tel,
            );
            if (existant) {
              const oldFid = { ...existant };
              const utilisee = cmd.fidelite_utilisee && existant.recompenses_disponibles > 0;
              existant.nb_commandes += 1;
              existant.total_depense_fdj += Math.max(0, cmd.total_fdj);
              if (utilisee) {
                existant.recompenses_disponibles = Math.max(
                  0,
                  existant.recompenses_disponibles - 1,
                );
                existant.recompenses_utilisees += 1;
              }
              if (existant.nb_commandes % seuil === 0) {
                existant.recompenses_disponibles += 1;
              }
              existant.derniere_commande_at = nowIso;
              existant.updated_at = nowIso;
              mockDb.broadcast("fidelite_clients", "UPDATE", { ...existant }, oldFid);
            } else {
              const nouvFid: MockFideliteClient = {
                id: `mock-fid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                restaurant_id: cmd.restaurant_id,
                telephone: tel,
                nb_commandes: 1,
                total_depense_fdj: Math.max(0, cmd.total_fdj),
                recompenses_disponibles: 1 % seuil === 0 ? 1 : 0,
                recompenses_utilisees: 0,
                derniere_commande_at: nowIso,
                created_at: nowIso,
                updated_at: nowIso,
              };
              fidelites.push(nouvFid);
              mockDb.broadcast("fidelite_clients", "INSERT", nouvFid);
            }
          }
        }
      }

      if (this.tableName === "paiements_addition") {
        const paiement = record as unknown as MockPaiementAddition;
        const tousPaiements = mockDb.getTable<MockPaiementAddition>("paiements_addition");
        const commandes = mockDb.getTable<MockCommande>("commandes");
        const cmd = commandes.find((c) => c.id === paiement.commande_id);
        if (cmd) {
          const oldCmd = { ...cmd };
          const totalPaye = tousPaiements
            .filter((p) => p.commande_id === cmd.id)
            .reduce((s, p) => s + Math.max(0, p.montant_fdj), 0);
          cmd.montant_paye_fdj = Math.min(cmd.total_fdj, totalPaye);
          if (totalPaye >= cmd.total_fdj) {
            cmd.statut_paiement = "paye";
            cmd.mode_paiement = paiement.mode_paiement;
            cmd.paiement_verifie_at = nowIso;
          }
          mockDb.broadcast("commandes", "UPDATE", { ...cmd }, oldCmd);
        }
      }

      if (this.tableName === "lignes_commande") {
        const commandes = mockDb.getTable<MockCommande>("commandes");
        const toutesLignes = mockDb.getTable<MockLigneCommande>("lignes_commande");
        const ligneInseree = record as unknown as MockLigneCommande;
        const cid = ligneInseree.commande_id;
        const cmd = commandes.find((c) => c.id === cid);
        if (cmd) {
          const sousTotal = toutesLignes
            .filter((l) => l.commande_id === cid)
            .reduce((s, l) => s + l.quantite * l.prix_unitaire_fdj, 0);
          cmd.total_fdj = Math.max(
            0,
            sousTotal + (cmd.frais_livraison_fdj || 0) - (cmd.remise_fdj || 0),
          );
          mockDb.saveToStorage();
        }
        if (ligneInseree.plat_id) {
          const plats = mockDb.getTable<MockPlat>("plats");
          const plat = plats.find((p) => p.id === ligneInseree.plat_id);
          if (plat && plat.stock_portions !== null && plat.stock_portions !== undefined) {
            const oldPlat = { ...plat };
            const suivant = Math.max(0, plat.stock_portions - ligneInseree.quantite);
            plat.stock_portions = suivant;
            if (suivant === 0) plat.disponible = false;
            mockDb.broadcast("plats", "UPDATE", { ...plat }, oldPlat);
          }
        }
      }
    });

    return createMutationResult(createdItems, !Array.isArray(values));
  }

  upsert(values: Partial<T> | Array<Partial<T>>, options?: { onConflict?: string }) {
    const items = Array.isArray(values) ? values : [values];
    const table = mockDb.getTable<T>(this.tableName);
    const conflictKey = options?.onConflict ?? "id";
    const resultItems: T[] = [];

    items.forEach((item) => {
      const conflictVal = item[conflictKey];
      const existingIndex =
        conflictVal !== undefined ? table.findIndex((r) => r[conflictKey] === conflictVal) : -1;
      if (existingIndex >= 0) {
        const oldRecord = { ...table[existingIndex]! };
        const updated = { ...oldRecord, ...item } as T;
        table[existingIndex] = updated;
        resultItems.push(updated);
        mockDb.broadcast(this.tableName, "UPDATE", updated, oldRecord);
      } else {
        const created = {
          id:
            (item["id"] as string) ||
            `mock-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          created_at: (item["created_at"] as string) || new Date().toISOString(),
          ...item,
        } as unknown as T;
        table.push(created);
        resultItems.push(created);
        mockDb.broadcast(this.tableName, "INSERT", created);
      }
    });

    return createMutationResult(resultItems, !Array.isArray(values));
  }

  update(values: Partial<T>) {
    this.pendingUpdate = values;
    return this;
  }

  delete() {
    this.pendingDelete = true;
    return this;
  }

  private runUpdate(): { data: T[] | T | null; error: null } {
    const table = mockDb.getTable<T>(this.tableName);
    const matches: T[] = [];

    table.forEach((record, index) => {
      if (matchesFilters(record, this.filters)) {
        const oldRecord = { ...record };
        const updated = { ...record, ...this.pendingUpdate } as T;
        table[index] = updated;
        matches.push(updated);
        mockDb.broadcast(this.tableName, "UPDATE", updated, oldRecord);
      }
    });

    return {
      data: this.isSingle ? (matches[0] ?? null) : matches,
      error: null,
    };
  }

  private runDelete(): { data: T[]; error: null } {
    const table = mockDb.getTable<T>(this.tableName);
    const retained: T[] = [];
    const deleted: T[] = [];

    table.forEach((record) => {
      if (matchesFilters(record, this.filters)) {
        deleted.push(record);
        mockDb.broadcast(this.tableName, "DELETE", null, record);
      } else {
        retained.push(record);
      }
    });

    table.length = 0;
    table.push(...retained);

    return { data: deleted, error: null };
  }

  private execute(): { data: T[] | T | null; error: null; count?: number } {
    if (this.pendingUpdate) {
      return this.runUpdate();
    }
    if (this.pendingDelete) {
      return this.runDelete();
    }

    let rows = [...mockDb.getTable<T>(this.tableName)].filter((r) =>
      matchesFilters(r, this.filters),
    );

    const totalCount = rows.length;

    for (const clause of this.orderClauses) {
      rows.sort((a, b) => {
        const valA = a[clause.field];
        const valB = b[clause.field];
        if (valA === valB) return 0;
        if (valA === null || valA === undefined) return clause.ascending ? -1 : 1;
        if (valB === null || valB === undefined) return clause.ascending ? 1 : -1;
        if (valA < valB) return clause.ascending ? -1 : 1;
        return clause.ascending ? 1 : -1;
      });
    }

    if (typeof this.limitCount === "number") {
      rows = rows.slice(0, this.limitCount);
    }

    return {
      data: this.isSingle ? (rows[0] ?? null) : rows,
      error: null,
      ...(this.countMode ? { count: totalCount } : {}),
    };
  }

  then<TResult1 = { data: T[] | T | null; error: null; count?: number }, TResult2 = never>(
    onfulfilled?:
      | ((value: {
          data: T[] | T | null;
          error: null;
          count?: number;
        }) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    const result = this.execute();
    return Promise.resolve(result).then(onfulfilled, onrejected);
  }
}

class MockRealtimeChannel {
  private name: string;

  constructor(name: string) {
    this.name = name;
  }

  on(
    _event: string,
    filter: { event?: string; schema?: string; table?: string },
    callback: (payload: { new: unknown; old: unknown; eventType: string }) => void,
  ) {
    mockDb.addListener(this.name, filter.event ?? "*", filter.table ?? "*", callback);
    return this;
  }

  subscribe(statusCallback?: (status: string) => void) {
    if (statusCallback) {
      setTimeout(() => statusCallback("SUBSCRIBED"), 10);
    }
    return this;
  }
}

async function blobToDataUrl(blob: Blob): Promise<string> {
  if (typeof FileReader !== "undefined") {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error ?? new Error("Lecture image impossible"));
      reader.readAsDataURL(blob);
    });
  }
  const buffer = await blob.arrayBuffer();
  const base64 = Buffer.from(buffer).toString("base64");
  return `data:${blob.type || "image/jpeg"};base64,${base64}`;
}

export function createMockSupabaseClient() {
  return {
    from: (tableName: string) => new MockQueryBuilder(tableName),
    rpc: async (fnName: string, params?: Record<string, unknown>) => {
      if (fnName === "suivi_commandes") {
        const suivis = Array.isArray(params?.["_suivis"])
          ? (params["_suivis"] as Array<{ id?: string; jeton?: string }>)
          : [];
        const commandes = mockDb
          .getTable<MockCommande & { jeton_suivi?: string }>("commandes")
          .filter((c) =>
            suivis.some(
              (s) =>
                s?.id === c.id &&
                typeof s?.jeton === "string" &&
                s.jeton.length >= 24 &&
                c.jeton_suivi === s.jeton,
            ),
          )
          .map(({ jeton_suivi: _j, ...publicCols }) => publicCols);
        return { data: commandes, error: null };
      }
      if (fnName === "valider_code_promo") {
        const restoId = String(params?.["p_restaurant_id"] ?? "");
        const codeSaisi = String(params?.["p_code"] ?? "")
          .trim()
          .toUpperCase();
        const sousTotal = Math.max(0, Math.round(Number(params?.["p_sous_total"] ?? 0) || 0));
        if (!codeSaisi) {
          return {
            data: { valide: false, message: "Veuillez saisir un code promo.", remise_fdj: 0 },
            error: null,
          };
        }
        const promo = mockDb
          .getTable<MockCodePromo>("codes_promo")
          .find(
            (p) =>
              p.restaurant_id === restoId && p.actif && p.code.trim().toUpperCase() === codeSaisi,
          );
        if (!promo) {
          return {
            data: { valide: false, message: "Code promo invalide ou inactif.", remise_fdj: 0 },
            error: null,
          };
        }
        const aujourdhui = new Date().toISOString().slice(0, 10);
        if (promo.date_fin && promo.date_fin < aujourdhui) {
          return {
            data: { valide: false, message: "Ce code promo est expiré.", remise_fdj: 0 },
            error: null,
          };
        }
        if (
          promo.max_utilisations !== null &&
          promo.utilisations_actuelles >= promo.max_utilisations
        ) {
          return {
            data: {
              valide: false,
              message: "Ce code promo a atteint sa limite d'utilisations.",
              remise_fdj: 0,
            },
            error: null,
          };
        }
        if (sousTotal < promo.minimum_commande_fdj) {
          return {
            data: {
              valide: false,
              message: `Minimum de commande requis : ${promo.minimum_commande_fdj} FDJ.`,
              remise_fdj: 0,
            },
            error: null,
          };
        }
        const remise = calculerRemiseFdj(sousTotal, promo.type_remise, promo.valeur_remise);
        return {
          data: {
            valide: true,
            code: promo.code,
            type_remise: promo.type_remise,
            valeur_remise: promo.valeur_remise,
            remise_fdj: remise,
            message:
              promo.type_remise === "pourcentage"
                ? `Code appliqué : -${promo.valeur_remise}%`
                : `Code appliqué : -${promo.valeur_remise} FDJ`,
          },
          error: null,
        };
      }
      if (fnName === "consulter_fidelite_client") {
        const restoId = String(params?.["p_restaurant_id"] ?? "");
        const tel = normaliserTelephoneClient(String(params?.["p_telephone"] ?? ""));
        const resto = mockDb
          .getTable<TableData["restaurants"][number]>("restaurants")
          .find((r) => r.id === restoId);
        if (!resto || !resto.fidelite_active) {
          return { data: { active: false }, error: null };
        }
        const client = mockDb
          .getTable<MockFideliteClient>("fidelite_clients")
          .find((f) => f.restaurant_id === restoId && f.telephone === tel);
        const nbCommandes = client?.nb_commandes ?? 0;
        const seuil = Math.max(1, resto.fidelite_seuil_commandes || 5);
        return {
          data: {
            active: true,
            telephone: tel,
            nb_commandes: nbCommandes,
            total_depense_fdj: client?.total_depense_fdj ?? 0,
            seuil_commandes: seuil,
            type_remise: resto.fidelite_type_remise ?? "pourcentage",
            valeur_remise: resto.fidelite_valeur_remise ?? 10,
            recompenses_disponibles: client?.recompenses_disponibles ?? 0,
            progression: nbCommandes % seuil,
          },
          error: null,
        };
      }
      if (fnName === "valider_demande_abonnement") {
        const demandeId = String(params?.["p_demande_id"] ?? "");
        const decision = String(params?.["p_decision"] ?? "");
        const note = params?.["p_note"] ? String(params["p_note"]).trim() || null : null;
        if (decision !== "validee" && decision !== "refusee") {
          return { data: null, error: { message: "Décision invalide." } };
        }
        const demandes = mockDb.getTable<Record<string, unknown>>("demandes_abonnement");
        const demande = demandes.find((d) => d["id"] === demandeId);
        if (!demande) {
          return { data: null, error: { message: "Demande introuvable." } };
        }
        if (demande["statut"] !== "en_attente") {
          return { data: null, error: { message: "Cette demande a déjà été traitée." } };
        }
        const nowIso = new Date().toISOString();
        demande["statut"] = decision;
        demande["note_admin"] = note;
        demande["traite_par"] = mockDb.getActiveUser()?.id ?? null;
        demande["traite_at"] = nowIso;

        let nouvelExpire: string | null = null;
        if (decision === "validee") {
          const restos = mockDb.getTable<TableData["restaurants"][number]>("restaurants");
          const resto = restos.find((r) => r.id === demande["restaurant_id"]);
          if (resto) {
            const baseMs = Math.max(
              resto.abonnement_expire_le ? new Date(resto.abonnement_expire_le).getTime() : 0,
              Date.now(),
            );
            const ajoutMs =
              demande["cycle"] === "annuel" ? 365 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
            nouvelExpire = new Date(baseMs + ajoutMs).toISOString();
            resto.statut_abonnement = "actif";
            resto.forfait = String(demande["forfait"] ?? "essentiel");
            resto.cycle_abonnement = String(demande["cycle"] ?? "mensuel");
            resto.abonnement_expire_le = nouvelExpire;
            resto.updated_at = nowIso;
          }
        }
        mockDb.saveToStorage();
        return {
          data: { ok: true, statut: decision, abonnement_expire_le: nouvelExpire },
          error: null,
        };
      }
      return { data: [], error: null };
    },
    storage: {
      from: (bucket: string) => ({
        upload: async (path: string, file: Blob) => {
          const dataUrl = await blobToDataUrl(file);
          mockDb.saveFile(`${bucket}/${path}`, dataUrl);
          return { data: { path }, error: null };
        },
        createSignedUrl: async (path: string, _expiresIn: number) => {
          const signedUrl = mockDb.getFile(`${bucket}/${path}`) ?? "";
          return { data: { signedUrl }, error: null };
        },
        getPublicUrl: (path: string) => ({
          data: { publicUrl: mockDb.getFile(`${bucket}/${path}`) ?? "" },
        }),
      }),
    },
    channel: (name: string) => new MockRealtimeChannel(name),
    removeChannel: (channel: MockRealtimeChannel | { name: string }) => {
      const channelName =
        typeof channel === "object" && "name" in channel
          ? (channel as { name: string }).name
          : String(channel);
      mockDb.removeChannel(channelName);
      return Promise.resolve();
    },
    auth: {
      getUser: async () => ({
        data: { user: mockDb.getActiveUser() },
        error: null,
      }),
      getSession: async () => {
        const user = mockDb.getActiveUser();
        return {
          data: {
            session: user ? { access_token: `mock:${user.id}`, user } : null,
          },
          error: null,
        };
      },
      signInWithPassword: async (params: { email: string; password: string }) => {
        const normalized = params.email.trim().toLowerCase();
        const users = mockDb.getUsers();
        let found = users.find((u) => u.email.toLowerCase() === normalized);
        if (
          !found &&
          (normalized === "admin@cheyberlula.dj" || normalized === "admin@chezberlula.dj")
        ) {
          found = users[0];
        }
        if (!found) {
          return {
            data: { user: null, session: null },
            error: { message: "Invalid login credentials" },
          };
        }
        if (found.password && found.password !== params.password) {
          return {
            data: { user: null, session: null },
            error: { message: "Invalid login credentials" },
          };
        }
        found.last_sign_in_at = new Date().toISOString();
        mockDb.setActiveUserId(found.id);
        mockDb.saveToStorage();
        return {
          data: {
            user: found,
            session: { access_token: `mock:${found.id}`, user: found },
          },
          error: null,
        };
      },
      signUp: async (params: {
        email: string;
        password: string;
        options?: { data?: { nom_complet?: string } };
      }) => {
        const normalized = params.email.trim().toLowerCase();
        const users = mockDb.getUsers();
        if (users.some((u) => u.email.toLowerCase() === normalized)) {
          return {
            data: { user: null, session: null },
            error: { message: "User already registered" },
          };
        }
        const user: MockUser = {
          id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          email: normalized,
          password: params.password,
          user_metadata: params.options?.data ?? {},
          app_metadata: {},
          aud: "authenticated",
          created_at: new Date().toISOString(),
          last_sign_in_at: new Date().toISOString(),
          identities: [{ id: `id-${Date.now()}` }],
        };
        users.push(user);
        mockDb.saveToStorage();
        return { data: { user, session: null }, error: null };
      },
      resetPasswordForEmail: async () => ({ data: {}, error: null }),
      verifyOtp: async () => ({
        data: { user: null, session: null },
        error: { message: "Vérification OTP indisponible en mode démo local." },
      }),
      updateUser: async (params: { password?: string }) => {
        const user = mockDb.getActiveUser();
        if (user && params.password) {
          user.password = params.password;
          mockDb.saveToStorage();
        }
        return { data: { user }, error: null };
      },
      onAuthStateChange: (
        cb: (event: string, session: { access_token: string; user: MockUser } | null) => void,
      ) => {
        const unsubscribe = mockDb.addAuthListener(cb);
        return {
          data: {
            subscription: {
              unsubscribe,
            },
          },
        };
      },
      signOut: async () => {
        mockDb.setActiveUserId(null);
        return { error: null };
      },
      admin: {
        createUser: async (params: {
          email: string;
          password?: string;
          email_confirm?: boolean;
          user_metadata?: { nom_complet?: string };
        }) => {
          const normalized = params.email.trim().toLowerCase();
          const users = mockDb.getUsers();
          if (users.some((u) => u.email.toLowerCase() === normalized)) {
            return {
              data: { user: null },
              error: { message: "User already registered" },
            };
          }
          const user: MockUser = {
            id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            email: normalized,
            ...(params.password !== undefined ? { password: params.password } : {}),
            user_metadata: params.user_metadata ?? {},
            app_metadata: {},
            aud: "authenticated",
            created_at: new Date().toISOString(),
            last_sign_in_at: null,
            identities: [{ id: `id-${Date.now()}` }],
          };
          users.push(user);
          mockDb.saveToStorage();
          return { data: { user }, error: null };
        },
        inviteUserByEmail: async (email: string, options?: { data?: { nom_complet?: string } }) => {
          const normalized = email.trim().toLowerCase();
          const users = mockDb.getUsers();
          if (users.some((u) => u.email.toLowerCase() === normalized)) {
            return {
              data: { user: null },
              error: { message: "User already registered" },
            };
          }
          const user: MockUser = {
            id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            email: normalized,
            user_metadata: options?.data ?? {},
            app_metadata: {},
            aud: "authenticated",
            created_at: new Date().toISOString(),
            last_sign_in_at: null,
            identities: [{ id: `id-${Date.now()}` }],
          };
          users.push(user);
          mockDb.saveToStorage();
          return { data: { user }, error: null };
        },
        getUserById: async (userId: string) => {
          const user = mockDb.getUsers().find((u) => u.id === userId) ?? null;
          return { data: { user }, error: null };
        },
        deleteUser: async (userId: string) => {
          const users = mockDb.getUsers();
          const idx = users.findIndex((u) => u.id === userId);
          if (idx >= 0) {
            users.splice(idx, 1);
            mockDb.saveToStorage();
          }
          return { error: null };
        },
      },
    },
  };
}
