import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export type Langue = "fr" | "ar" | "en" | "so";

export const LANGUES: ReadonlyArray<{ code: Langue; label: string; nom: string }> = [
  { code: "fr", label: "FR", nom: "Français" },
  { code: "ar", label: "AR", nom: "العربية" },
  { code: "en", label: "EN", nom: "English" },
  { code: "so", label: "SO", nom: "Soomaali" },
];

const STORAGE_KEY = "dalboqr_lang";

type Dictionnaire = {
  // Common
  common: {
    home: string;
    login: string;
    logout: string;
    freeTrial: string;
    createRestaurant: string;
    seeDemo: string;
    add: string;
    cancel: string;
    confirm: string;
    copy: string;
    copied: string;
    print: string;
    printTicket: string;
    close: string;
    loading: string;
    online: string;
    offline: string;
    liveActive: string;
    connecting: string;
    refresh: string;
    optional: string;
    total: string;
    subtotal: string;
    discount: string;
    table: string;
    validate: string;
    refuse: string;
    back: string;
    restaurantSpace: string;
    viewClientQr: string;
    soldOut: string;
    stockLeft: string;
    recommended: string;
    noCommitment: string;
    perMonth: string;
    perYear: string;
    free: string;
    days: string;
    monthly: string;
    annual: string;
    twoMonthsFree: string;
    soundOn: string;
    soundOff: string;
    receipt: string;
    pay: string;
    note: string;
  };
  // Landing
  landing: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    features: {
      qrTitle: string;
      qrText: string;
      liveTitle: string;
      liveText: string;
      kitchenTitle: string;
      kitchenText: string;
      teamTitle: string;
      teamText: string;
      payTitle: string;
      payText: string;
      cashTitle: string;
      cashText: string;
    };
    pricingTitle: string;
    pricingSubtitle: string;
    trialName: string;
    trialDesc: string;
    trialCta: string;
    trialPoints: string[];
    essentialName: string;
    essentialDesc: string;
    essentialBadgeAnnual: string;
    essentialCta: string;
    essentialPoints: string[];
    proName: string;
    proDesc: string;
    proBadgeAnnual: string;
    proCta: string;
    proPoints: string[];
    orAnnualPrefix: string;
    paymentNote: string;
    whatsappActivation: string;
    footer: string;
  };
  // Auth & Inscription
  auth: {
    backHome: string;
    titleLogin: string;
    titleForgot: string;
    titleOtp: string;
    titleFirstAdmin: string;
    firstAdminHint: string;
    otpHint: string;
    fullName: string;
    email: string;
    password: string;
    otpCode: string;
    newPassword: string;
    pleaseWait: string;
    sendCode: string;
    validatePassword: string;
    createAndLogin: string;
    submitLogin: string;
    resendCode: string;
    forgotPassword: string;
    backToLogin: string;
    newRestaurantPrompt: string;
    createAccount: string;
  };
  inscription: {
    title: string;
    subtitle: string;
    restaurantLegend: string;
    restaurantName: string;
    phone: string;
    address: string;
    managerLegend: string;
    fullName: string;
    email: string;
    passwordMin: string;
    creating: string;
    submit: string;
    alreadyRegistered: string;
    login: string;
    successTitle: string;
    goToLogin: string;
  };
  // Client menu /r/$slug
  menu: {
    qrBadge: string;
    notFoundTitle: string;
    notFoundDesc: string;
    subtitle: string;
    closedTitle: string;
    closedSuspended: string;
    orderTracking: string;
    orderNumber: string;
    cancelledByResto: string;
    callServer: string;
    requestBill: string;
    serverCooldown: string;
    billCooldown: string;
    yourTable: string;
    tableSelected: string;
    selectTablePrompt: string;
    offers: string;
    lastDay: string;
    validUntil: string;
    noDishInCategory: string;
    optionsAvailable: string;
    orderConfirmedTitle: string;
    kitchenNotified: string;
    downloadReceipt: string;
    viewOrder: string;
    yourOrder: string;
    noTableSelected: string;
    paymentMethod: string;
    payWith: string;
    merchantAccount: string;
    restaurantNumber: string;
    accountHolder: string;
    phonePlaceholder: string;
    refPlaceholder: string;
    promoCode: string;
    apply: string;
    verifying: string;
    promoApplied: string;
    loyaltyPhone: string;
    verify: string;
    loyaltyProgress: string;
    orders: string;
    rewardAvailable: string;
    useReward: string;
    rewardActivated: string;
    kitchenNote: string;
    kitchenNotePlaceholder: string;
    restaurantClosedBtn: string;
    sending: string;
    orderBtn: string;
    selectTableToOrder: string;
    chooseTableCall: string;
    chooseTableBill: string;
    chooseTableDesc: string;
    allCategories: string;
    searchPlaceholder: string;
    noSearchResults: string;
    clearSearch: string;
    inStock: string;
    lowStock: string;
    openNow: string;
    closedNow: string;
    loyaltyActive: string;
    deliveryLabel: string;
    myCart: string;
    viewCart: string;
    lightMode: string;
    darkMode: string;
  };
  // Navigation & Dashboards
  nav: {
    spaces: string;
    clientSide: string;
    clientMenu: string;
    printableMenu: string;
    platform: string;
    admin: string;
    server: string;
    kitchen: string;
    cashier: string;
    qrCodes: string;
    ops: string;
    administration: string;
    kdsTitle: string;
    serverTitle: string;
    adminTitle: string;
  };
  admin: {
    heading: string;
    subheading: string;
    activeOrders: string;
    todayTotal: string;
    served: string;
    offlineBanner: string;
    pendingSync: string;
    syncBtn: string;
    tabs: {
      direct: string;
      historique: string;
      menu: string;
      boutique: string;
      promos: string;
      rapports: string;
      equipe: string;
      abonnement: string;
    };
    filters: {
      toutes: string;
      en_attente: string;
      paye: string;
      servie: string;
      annulee: string;
    };
    emptyOrders: string;
    emptyHistory: string;
    markPreparing: string;
    markServed: string;
    reopen: string;
    collect: string;
    cancelOrder: string;
  };
  equipe: {
    heading: string;
    subheading: string;
    addMember: string;
    fullName: string;
    email: string;
    password: string;
    phoneOptional: string;
    pinOptional: string;
    role: string;
    roles: {
      CUISINE: string;
      SERVEUR: string;
      CAISSIER: string;
    };
    createBtn: string;
    creatingBtn: string;
    statusActive: string;
    statusSuspended: string;
    pinConfigured: string;
    noPin: string;
    activate: string;
    suspend: string;
    setPin: string;
    changePin: string;
    savePin: string;
    removeMember: string;
    emptyTeam: string;
    activityTitle: string;
    activityEmpty: string;
    totalMembers: string;
    activeCount: string;
    suspendedCount: string;
    pinCount: string;
    switchEmployeeBtn: string;
    activeEmployee: string;
    pinDialogTitle: string;
    pinDialogDesc: string;
    pinInvalid: string;
    pinClear: string;
  };
  caisse: {
    heading: string;
    subheading: string;
    reports: string;
    toCollect: string;
    pendingOrders: string;
    collectedToday: string;
    allCollected: string;
    paidLabel: string;
    remainingLabel: string;
    partialPayment: string;
    paymentRefused: string;
    changeTable: string;
    splitBill: string;
    cashIn: string;
  };
  serveur: {
    heading: string;
    subheading: string;
    empty: string;
  };
  cuisine: {
    heading: string;
    subheading: string;
    newOrders: string;
    preparing: string;
    ready: string;
    startBtn: string;
    readyBtn: string;
    emptyColumn: string;
  };
  plateforme: {
    heading: string;
    subheading: string;
    restaurants: string;
    activeSubs: string;
    inTrial: string;
    pendingDemands: string;
    processedVolume: string;
    pendingSectionTitle: string;
    pendingSectionDesc: string;
    noPendingDemands: string;
    whatsappManager: string;
    notePlaceholder: string;
    validateLabel: string;
    refuseLabel: string;
    recentHistory: string;
    addRestoPlaceholder: string;
    phonePlaceholder: string;
    addBtn: string;
    planLabel: string;
    expiresLabel: string;
    ordersCount: string;
    accountsCount: string;
    shopOnline: string;
    shopDisabled: string;
    shopBtn: string;
    menuBtn: string;
  };
  abonnement: {
    currentTitle: string;
    plan: string;
    cycle: string;
    expiry: string;
    subscribeTitle: string;
    subscribeSubtitle: string;
    paymentModeLabel: string;
    officialNumberLabel: string;
    cashNumberLabel: string;
    exactAmount: string;
    txRefLabel: string;
    payerPhoneLabel: string;
    submitBtn: string;
    submitting: string;
    successTitle: string;
    whatsappBtn: string;
    historyTitle: string;
    noHistory: string;
    resendWhatsapp: string;
  };
};

const FR: Dictionnaire = {
  common: {
    home: "Accueil",
    login: "Connexion",
    logout: "Se déconnecter",
    freeTrial: "Essai gratuit",
    createRestaurant: "Créer mon restaurant",
    seeDemo: "Voir une démo",
    add: "Ajouter",
    cancel: "Annuler",
    confirm: "Confirmer",
    copy: "Copier",
    copied: "Copié",
    print: "Imprimer",
    printTicket: "Imprimer ticket",
    close: "Fermer",
    loading: "Chargement…",
    online: "En ligne",
    offline: "Hors ligne",
    liveActive: "Temps réel actif",
    connecting: "Connexion…",
    refresh: "Actualiser",
    optional: "optionnel",
    total: "Total",
    subtotal: "Sous-total",
    discount: "Remise",
    table: "Table",
    validate: "Valider",
    refuse: "Refuser",
    back: "Retour",
    restaurantSpace: "Espace restaurant",
    viewClientQr: "Vue Client QR",
    soldOut: "Épuisé",
    stockLeft: "restant",
    recommended: "Recommandé",
    noCommitment: "Sans engagement",
    perMonth: "/ mois",
    perYear: "/ an",
    free: "Gratuit",
    days: "jours",
    monthly: "Mensuel",
    annual: "Annuel",
    twoMonthsFree: "2 mois offerts",
    soundOn: "Bip sonore",
    soundOff: "Muet",
    receipt: "Reçu",
    pay: "Payer",
    note: "Note",
  },
  landing: {
    heroEyebrow: "Pour les restaurants de Djibouti",
    heroTitle: "Le menu QR qui fait tourner tout votre restaurant.",
    heroSubtitle:
      "Carte digitale, commandes à table, cuisine, service et caisse synchronisés en temps réel. Prix en FDJ, paiements D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay ou espèces.",
    features: {
      qrTitle: "Menu QR par table",
      qrText: "Vos clients scannent, choisissent et commandent sans attendre.",
      liveTitle: "Commandes en direct",
      liveText: "Chaque commande arrive instantanément avec une alerte sonore.",
      kitchenTitle: "Écran cuisine",
      kitchenText: "Nouvelles, en préparation, prêtes : la cuisine suit tout d'un coup d'œil.",
      teamTitle: "Équipe et rôles",
      teamText: "Serveurs, cuisine, caissiers : chacun son espace et ses droits.",
      payTitle: "7 paiements Djibouti",
      payText: "D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay et espèces.",
      cashTitle: "Caisse & rapports",
      cashText: "Division d'addition, tickets 58/80mm/PDF et exports Excel/PDF.",
    },
    pricingTitle: "Tarifs simples",
    pricingSubtitle: "Commencez gratuitement pendant 14 jours, sans carte bancaire ni engagement.",
    trialName: "Essai",
    trialDesc: "Testez Dalbo QR en conditions réelles avant de vous abonner.",
    trialCta: "Démarrer l'essai gratuit",
    trialPoints: [
      "Accès complet pendant 14 jours",
      "Menu QR illimité & QR codes par table",
      "Commandes à table, cuisine, salle et caisse",
      "Paiements D-Money, Waafi & espèces",
    ],
    essentialName: "Essentiel",
    essentialDesc: "Tout pour digitaliser votre salle et encaisser rapidement.",
    essentialBadgeAnnual: "2 mois offerts — économisez 10 000 FDJ",
    essentialCta: "Choisir Essentiel",
    essentialPoints: [
      "Menu QR illimité & carte imprimable PDF",
      "Commandes à table en temps réel avec alertes",
      "Écran cuisine, service en salle et caisse",
      "Tickets thermiques 58mm / 80mm / PDF",
      "Paiements D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay & espèces",
      "Appels serveur en temps réel & stock portions",
    ],
    proName: "Pro",
    proDesc: "Pour piloter vos ventes, fidéliser et vendre en ligne.",
    proBadgeAnnual: "2 mois offerts — économisez 16 000 FDJ",
    proCta: "Choisir Pro",
    proPoints: [
      "Tout le forfait Essentiel inclus",
      "Rapports financiers & export Excel (CSV) / PDF",
      "Division de l'addition & changement de table",
      "Codes promo & programme de fidélité par téléphone",
      "Boutique en ligne (à emporter & livraison)",
      "Options/suppléments, horaires auto & mode hors-ligne",
    ],
    orAnnualPrefix: "Ou",
    paymentNote: "Paiement par D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay ou espèces",
    whatsappActivation: "Activation rapide sur WhatsApp au",
    footer: "Dalbo QR — Djibouti",
  },
  auth: {
    backHome: "Accueil",
    titleLogin: "Connexion",
    titleForgot: "Mot de passe oublié",
    titleOtp: "Vérifier le code reçu",
    titleFirstAdmin: "Créer le compte administrateur",
    firstAdminHint: "Première installation : ce compte gérera toute la plateforme.",
    otpHint: "Saisissez le code à 6 chiffres reçu à",
    fullName: "Nom complet",
    email: "E-mail",
    password: "Mot de passe",
    otpCode: "Code OTP à 6 chiffres",
    newPassword: "Nouveau mot de passe (min. 8 caractères)",
    pleaseWait: "Patientez…",
    sendCode: "Envoyer le code / lien",
    validatePassword: "Valider et changer le mot de passe",
    createAndLogin: "Créer et se connecter",
    submitLogin: "Connexion",
    resendCode: "Renvoyer un code par e-mail",
    forgotPassword: "Mot de passe oublié ?",
    backToLogin: "Retour à la connexion",
    newRestaurantPrompt: "Nouveau restaurant ?",
    createAccount: "Créer mon compte",
  },
  inscription: {
    title: "Créer mon restaurant",
    subtitle: "Essai gratuit 14 jours, sans carte bancaire.",
    restaurantLegend: "Restaurant",
    restaurantName: "Nom du restaurant",
    phone: "Téléphone",
    address: "Adresse / quartier",
    managerLegend: "Votre compte gérant",
    fullName: "Nom complet",
    email: "E-mail",
    passwordMin: "Mot de passe (8 caractères min.)",
    creating: "Création…",
    submit: "Créer mon restaurant",
    alreadyRegistered: "Déjà inscrit ?",
    login: "Connexion",
    successTitle: "Restaurant et compte créés",
    goToLogin: "Aller à la connexion",
  },
  menu: {
    qrBadge: "Menu QR",
    notFoundTitle: "Restaurant introuvable",
    notFoundDesc: "Vérifiez le QR code ou demandez au serveur.",
    subtitle: "Commandez depuis votre table, payez en mobile, bancaire ou espèces.",
    closedTitle: "Restaurant actuellement fermé",
    closedSuspended: "Les commandes en ligne sont momentanément indisponibles.",
    orderTracking: "Suivi de vos commandes",
    orderNumber: "Commande",
    cancelledByResto: "Annulée par le restaurant — rien ne vous sera facturé.",
    callServer: "Appeler le serveur",
    requestBill: "Demander l'addition",
    serverCooldown: "Serveur",
    billCooldown: "Addition",
    yourTable: "Votre table",
    tableSelected: "sélectionnée",
    selectTablePrompt: "Sélectionnez le numéro affiché sur votre table.",
    offers: "Offres du moment",
    lastDay: "Dernier jour",
    validUntil: "Valable jusqu'au",
    noDishInCategory: "Aucun plat dans cette catégorie.",
    optionsAvailable: "Tailles / suppléments au choix",
    orderConfirmedTitle: "confirmée",
    kitchenNotified: "La cuisine a été prévenue.",
    downloadReceipt: "Télécharger / Imprimer mon reçu",
    viewOrder: "Voir ma commande",
    yourOrder: "Votre commande",
    noTableSelected: "Aucune table sélectionnée",
    paymentMethod: "Mode de paiement",
    payWith: "Payer avec",
    merchantAccount: "Compte / N° marchand du restaurant",
    restaurantNumber: "Numéro du restaurant",
    accountHolder: "Titulaire",
    phonePlaceholder: "Votre numéro de téléphone (ex. 77 12 34 56)",
    refPlaceholder: "Code / référence de transaction",
    promoCode: "Code promo",
    apply: "Appliquer",
    verifying: "Vérif…",
    promoApplied: "appliqué",
    loyaltyPhone: "Téléphone (Fidélité)",
    verify: "Vérifier",
    loyaltyProgress: "Progression fidélité",
    orders: "commandes",
    rewardAvailable: "récompense(s) disponible(s) !",
    useReward: "Utiliser",
    rewardActivated: "Récompense activée",
    kitchenNote: "Note pour la cuisine",
    kitchenNotePlaceholder: "Sans piment, cuisson à point…",
    restaurantClosedBtn: "Restaurant fermé",
    sending: "Envoi en cours…",
    orderBtn: "Commander",
    selectTableToOrder: "Sélectionnez votre table pour valider",
    chooseTableCall: "Appeler le serveur — Table ?",
    chooseTableBill: "Demander l'addition — Table ?",
    chooseTableDesc: "Indiquez votre numéro de table pour prévenir le serveur immédiatement.",
    allCategories: "Tous",
    searchPlaceholder: "Rechercher un plat…",
    noSearchResults: "Aucun plat ne correspond à votre recherche.",
    clearSearch: "Effacer",
    inStock: "En stock",
    lowStock: "Dernières portions",
    openNow: "Ouvert",
    closedNow: "Fermé",
    loyaltyActive: "Fidélité active",
    deliveryLabel: "Livraison",
    myCart: "Mon panier",
    viewCart: "Voir le panier",
    lightMode: "Activer le mode clair",
    darkMode: "Activer le mode sombre",
  },
  nav: {
    spaces: "Espaces",
    clientSide: "Côté clients",
    clientMenu: "Menu client",
    printableMenu: "Carte imprimable",
    platform: "Plateforme",
    admin: "Commandes & gestion",
    server: "Service en salle",
    kitchen: "Écran cuisine",
    cashier: "Caisse",
    qrCodes: "QR codes des tables",
    ops: "Opérations",
    administration: "Administration",
    kdsTitle: "Écran Cuisine (KDS)",
    serverTitle: "Service & Tables",
    adminTitle: "Commandes en direct",
  },
  admin: {
    heading: "Commandes & Caisse",
    subheading: "Suivi en direct des tables, encaissements express et catalogue du restaurant",
    activeOrders: "Commandes actives",
    todayTotal: "Total du jour",
    served: "Servies",
    offlineBanner: "Mode hors ligne. Vos actions seront envoyées au retour du réseau.",
    pendingSync: "modification(s) en attente de synchronisation.",
    syncBtn: "Synchroniser",
    tabs: {
      direct: "Service en cours",
      historique: "Historique",
      menu: "Menu",
      boutique: "Boutique",
      promos: "Promos & Fidélité",
      rapports: "Rapports",
      equipe: "Équipe",
      abonnement: "Mon abonnement",
    },
    filters: {
      toutes: "Toutes",
      en_attente: "En attente",
      paye: "Payé",
      servie: "Servi",
      annulee: "Annulée",
    },
    emptyOrders: "Aucune commande en cours pour ce filtre.",
    emptyHistory: "Aucune commande dans l'historique pour ce filtre.",
    markPreparing: "En préparation",
    markServed: "Marquer servie",
    reopen: "Rouvrir",
    collect: "Encaisser",
    cancelOrder: "Annuler",
  },
  equipe: {
    heading: "Gestion de l'équipe",
    subheading: "Créez des accès Cuisine, Serveur et Caisse, gérez les codes PIN et les statuts.",
    addMember: "Ajouter un employé",
    fullName: "Nom complet",
    email: "Identifiant e-mail",
    password: "Mot de passe initial (8 car. min.)",
    phoneOptional: "Téléphone (optionnel)",
    pinOptional: "Code PIN 4 chiffres (optionnel)",
    role: "Rôle",
    roles: {
      CUISINE: "Cuisine",
      SERVEUR: "Serveur",
      CAISSIER: "Caisse",
    },
    createBtn: "Créer l'accès",
    creatingBtn: "Création…",
    statusActive: "Actif",
    statusSuspended: "Suspendu",
    pinConfigured: "PIN configuré",
    noPin: "Sans PIN",
    activate: "Activer",
    suspend: "Suspendre",
    setPin: "Définir PIN",
    changePin: "Changer PIN",
    savePin: "Enregistrer le PIN",
    removeMember: "Retirer",
    emptyTeam: "Aucun employé ajouté pour le moment.",
    activityTitle: "Journal d'activité récent",
    activityEmpty: "Aucune activité enregistrée pour le moment.",
    totalMembers: "Membres",
    activeCount: "Actifs",
    suspendedCount: "Suspendus",
    pinCount: "PIN actifs",
    switchEmployeeBtn: "Changer d'employé (PIN)",
    activeEmployee: "Employé actif",
    pinDialogTitle: "Déverrouillage rapide (PIN)",
    pinDialogDesc: "Saisissez votre code personnel à 4 chiffres.",
    pinInvalid: "Code PIN incorrect ou compte suspendu.",
    pinClear: "Effacer",
  },
  caisse: {
    heading: "Caisse",
    subheading: "Commandes en attente de paiement, mises à jour en direct.",
    reports: "Rapports financiers",
    toCollect: "À encaisser",
    pendingOrders: "Commandes en attente",
    collectedToday: "Encaissé aujourd'hui",
    allCollected: "Tout est encaissé.",
    paidLabel: "Payé",
    remainingLabel: "Reste",
    partialPayment: "Paiement partiel",
    paymentRefused: "Paiement refusé",
    changeTable: "Changer de table",
    splitBill: "Diviser l'addition",
    cashIn: "Encaisser",
  },
  serveur: {
    heading: "Service en Salle & Tables",
    subheading: "Prise de commande mobile, encaissements et service à table",
    empty: "Aucune commande active en salle.",
  },
  cuisine: {
    heading: "Écran Cuisine (KDS)",
    subheading: "Pilotage des tickets en direct : nouvelles commandes, préparation et plats prêts",
    newOrders: "Nouvelles commandes",
    preparing: "En préparation",
    ready: "Prêtes",
    startBtn: "Démarrer",
    readyBtn: "Prête",
    emptyColumn: "Aucune commande",
  },
  plateforme: {
    heading: "Plateforme",
    subheading: "Tous les restaurants abonnés à Dalbo QR.",
    restaurants: "Restaurants",
    activeSubs: "Abonnés actifs",
    inTrial: "En essai",
    pendingDemands: "Demandes en attente",
    processedVolume: "Volume traité",
    pendingSectionTitle: "Demandes d'abonnement en attente",
    pendingSectionDesc:
      "Validez en 1 clic pour activer le forfait et prolonger la date d'expiration (+30 j ou +1 an).",
    noPendingDemands: "Aucune demande d'abonnement en attente pour le moment.",
    whatsappManager: "WhatsApp gérant",
    notePlaceholder: "Note interne / motif (optionnel)",
    validateLabel: "Valider",
    refuseLabel: "Refuser",
    recentHistory: "Historique récent",
    addRestoPlaceholder: "Nom du nouveau restaurant",
    phonePlaceholder: "Téléphone",
    addBtn: "Ajouter",
    planLabel: "Forfait",
    expiresLabel: "Expire",
    ordersCount: "commandes",
    accountsCount: "comptes",
    shopOnline: "Boutique en ligne",
    shopDisabled: "Boutique désactivée",
    shopBtn: "Boutique",
    menuBtn: "Menu",
  },
  abonnement: {
    currentTitle: "Abonnement actuel",
    plan: "Forfait",
    cycle: "Cycle",
    expiry: "Date d'expiration",
    subscribeTitle: "Souscrire ou renouveler mon abonnement",
    subscribeSubtitle:
      "Validation rapide par l'équipe Dalbo QR après réception du reçu sur WhatsApp",
    paymentModeLabel: "Mode de paiement",
    officialNumberLabel: "Numéro officiel Dalbo QR",
    cashNumberLabel: "Paiement en espèces — contactez-nous sur WhatsApp pour convenir de la remise",
    exactAmount: "Montant exact à régler",
    txRefLabel: "Code / référence de transaction",
    payerPhoneLabel: "Téléphone du payeur",
    submitBtn: "Enregistrer ma demande & envoyer le reçu sur WhatsApp",
    submitting: "Enregistrement…",
    successTitle: "Demande enregistrée avec succès !",
    whatsappBtn: "Envoyer mon reçu sur WhatsApp",
    historyTitle: "Historique de mes demandes",
    noHistory: "Aucune demande d'abonnement enregistrée pour le moment.",
    resendWhatsapp: "Envoyer reçu WhatsApp",
  },
};

const AR: Dictionnaire = {
  common: {
    home: "الرئيسية",
    login: "تسجيل الدخول",
    logout: "تسجيل الخروج",
    freeTrial: "تجربة مجانية",
    createRestaurant: "إنشاء مطعمي",
    seeDemo: "مشاهدة عرض تجريبي",
    add: "إضافة",
    cancel: "إلغاء",
    confirm: "تأكيد",
    copy: "نسخ",
    copied: "تم النسخ",
    print: "طباعة",
    printTicket: "طباعة الإيصال",
    close: "إغلاق",
    loading: "جارٍ التحميل…",
    online: "متصل",
    offline: "غير متصل",
    liveActive: "البث المباشر نشط",
    connecting: "جارٍ الاتصال…",
    refresh: "تحديث",
    optional: "اختياري",
    total: "المجموع",
    subtotal: "المجموع الفرعي",
    discount: "خصم",
    table: "طاولة",
    validate: "تأكيد",
    refuse: "رفض",
    back: "رجوع",
    restaurantSpace: "مساحة المطعم",
    viewClientQr: "واجهة العميل QR",
    soldOut: "نفدت الكمية",
    stockLeft: "متبقٍ",
    recommended: "موصى به",
    noCommitment: "بدون التزام",
    perMonth: "/ شهر",
    perYear: "/ سنة",
    free: "مجاني",
    days: "يوماً",
    monthly: "شهري",
    annual: "سنوي",
    twoMonthsFree: "شهران مجاناً",
    soundOn: "صوت التنبيه",
    soundOff: "صامت",
    receipt: "الإيصال",
    pay: "دفع",
    note: "ملاحظة",
  },
  landing: {
    heroEyebrow: "لمطاعم جيبوتي",
    heroTitle: "قائمة QR التي تدير مطعمك بالكامل.",
    heroSubtitle:
      "قائمة رقمية، طلبات الطاولات، المطبخ، الخدمة والكاشير متزامنة في الوقت الفعلي. الأسعار بالفرنك الجيبوتي (FDJ)، مع D-Money وWaafi وCAC Pay وSabaPay وEAB وBCI Pay والنقد.",
    features: {
      qrTitle: "قائمة QR لكل طاولة",
      qrText: "يمسح الزبائن الرمز ويختارون ويطلبون فوراً دون انتظار.",
      liveTitle: "طلبات فورية مباشرة",
      liveText: "يصل كل طلب فوراً مع تنبيه صوتي واضح.",
      kitchenTitle: "شاشة المطبخ",
      kitchenText: "جديدة، قيد التحضير، جاهزة: يتابع المطبخ كل شيء بلمحة.",
      teamTitle: "الفريق والصلاحيات",
      teamText: "النُدل، المطبخ، الكاشير: لكل فرد مساحته وصلاحياته.",
      payTitle: "7 طرق دفع في جيبوتي",
      payText: "D-Money وWaafi وCAC Pay وSabaPay وEAB وBCI Pay والنقد.",
      cashTitle: "الكاشير والتقارير",
      cashText: "تقسيم الفاتورة، إيصالات 58/80mm/PDF وتصدير Excel/PDF.",
    },
    pricingTitle: "أسعار واضحة وبسيطة",
    pricingSubtitle: "ابدأ مجاناً لمدة 14 يوماً، دون بطاقة بنكية أو التزام.",
    trialName: "تجريبي",
    trialDesc: "جرّب Dalbo QR في مطعمك فعلياً قبل الاشتراك.",
    trialCta: "ابدأ التجربة المجانية",
    trialPoints: [
      "وصول كامل لمدة 14 يوماً",
      "قائمة QR غير محدودة ورموز لكل طاولة",
      "طلبات الطاولات، المطبخ، الصالة والكاشير",
      "الدفع عبر D-Money وWaafi والنقد",
    ],
    essentialName: "أساسي",
    essentialDesc: "كل ما تحتاجه لرقمنة صالتك وتحصيل المدفوعات بسرعة.",
    essentialBadgeAnnual: "شهران مجاناً — وفّر 10,000 FDJ",
    essentialCta: "اختر الأساسي",
    essentialPoints: [
      "قائمة QR غير محدودة وبطاقة قابلة للطباعة PDF",
      "طلبات طاولات مباشرة مع تنبيهات صوتية",
      "شاشة المطبخ، خدمة الصالة والكاشير",
      "طباعة إيصالات 58mm / 80mm / PDF",
      "D-Money وWaafi وCAC Pay وSabaPay وEAB وBCI Pay والنقد",
      "استدعاء النادل فوراً وإدارة مخزون الأطباق",
    ],
    proName: "احترافي",
    proDesc: "لإدارة المبيعات وبناء ولاء العملاء والبيع عبر الإنترنت.",
    proBadgeAnnual: "شهران مجاناً — وفّر 16,000 FDJ",
    proCta: "اختر الاحترافي",
    proPoints: [
      "يشمل جميع مزايا الباقة الأساسية",
      "التقارير المالية وتصدير Excel (CSV) / PDF",
      "تقسيم الفاتورة ونقل الطلب لطاولة أخرى",
      "أكواد الخصم وبرنامج الولاء برقم الهاتف",
      "متجر إلكتروني للطلبات الخارجية والتوصيل",
      "خيارات وإضافات الأطباق وساعات العمل التلقائية والعمل دون إنترنت",
    ],
    orAnnualPrefix: "أو",
    paymentNote: "الدفع عبر D-Money أو Waafi أو CAC Pay أو SabaPay أو EAB أو BCI Pay أو نقداً",
    whatsappActivation: "تفعيل سريع عبر واتساب على الرقم",
    footer: "Dalbo QR — جيبوتي",
  },
  auth: {
    backHome: "الرئيسية",
    titleLogin: "تسجيل الدخول",
    titleForgot: "نسيت كلمة المرور",
    titleOtp: "التحقق من الرمز",
    titleFirstAdmin: "إنشاء حساب المدير",
    firstAdminHint: "التثبيت الأول: سيدير هذا الحساب المنصة بالكامل.",
    otpHint: "أدخل الرمز المكون من 6 أرقام المرسل إلى",
    fullName: "الاسم الكامل",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    otpCode: "رمز التحقق (6 أرقام)",
    newPassword: "كلمة مرور جديدة (8 أحرف على الأقل)",
    pleaseWait: "يرجى الانتظار…",
    sendCode: "إرسال الرمز / الرابط",
    validatePassword: "تأكيد وتغيير كلمة المرور",
    createAndLogin: "إنشاء والدخول",
    submitLogin: "دخول",
    resendCode: "إعادة إرسال الرمز",
    forgotPassword: "هل نسيت كلمة المرور؟",
    backToLogin: "العودة لتسجيل الدخول",
    newRestaurantPrompt: "مطعم جديد؟",
    createAccount: "إنشاء حسابي",
  },
  inscription: {
    title: "إنشاء مطعمي",
    subtitle: "تجربة مجانية لمدة 14 يوماً، دون بطاقة بنكية.",
    restaurantLegend: "المطعم",
    restaurantName: "اسم المطعم",
    phone: "الهاتف",
    address: "العنوان / الحي",
    managerLegend: "حساب المدير",
    fullName: "الاسم الكامل",
    email: "البريد الإلكتروني",
    passwordMin: "كلمة المرور (8 أحرف على الأقل)",
    creating: "جارٍ الإنشاء…",
    submit: "إنشاء مطعمي",
    alreadyRegistered: "لديك حساب بالفعل؟",
    login: "تسجيل الدخول",
    successTitle: "تم إنشاء المطعم والحساب",
    goToLogin: "الذهاب لتسجيل الدخول",
  },
  menu: {
    qrBadge: "قائمة QR",
    notFoundTitle: "المطعم غير موجود",
    notFoundDesc: "تحقق من رمز QR أو اطلب المساعدة من النادل.",
    subtitle: "اطلب من طاولتك وادفع عبر الهاتف أو البنك أو نقداً.",
    closedTitle: "المطعم مغلق حالياً",
    closedSuspended: "الطلبات الإلكترونية غير متاحة مؤقتاً.",
    orderTracking: "تتبع طلباتك",
    orderNumber: "طلب",
    cancelledByResto: "تم إلغاء الطلب من المطعم — لن يتم احتساب أي مبلغ.",
    callServer: "استدعاء النادل",
    requestBill: "طلب الفاتورة",
    serverCooldown: "النادل",
    billCooldown: "الفاتورة",
    yourTable: "طاولتك",
    tableSelected: "محددة",
    selectTablePrompt: "اختر الرقم الموجود على طاولتك.",
    offers: "عروض اليوم",
    lastDay: "آخر يوم",
    validUntil: "سارٍ حتى",
    noDishInCategory: "لا توجد أطباق في هذا القسم.",
    optionsAvailable: "أحجام / إضافات متاحة",
    orderConfirmedTitle: "مؤكد",
    kitchenNotified: "تم إبلاغ المطبخ.",
    downloadReceipt: "تحميل / طباعة الإيصال",
    viewOrder: "عرض طلبي",
    yourOrder: "طلبك",
    noTableSelected: "لم يتم اختيار طاولة",
    paymentMethod: "طريقة الدفع",
    payWith: "الدفع عبر",
    merchantAccount: "رقم حساب التاجر للمطعم",
    restaurantNumber: "رقم المطعم",
    accountHolder: "صاحب الحساب",
    phonePlaceholder: "رقم هاتفك (مثال: 77 12 34 56)",
    refPlaceholder: "رمز / مرجع المعاملة",
    promoCode: "كود الخصم",
    apply: "تطبيق",
    verifying: "تحقق…",
    promoApplied: "تم تطبيقه",
    loyaltyPhone: "الهاتف (برنامج الولاء)",
    verify: "تحقق",
    loyaltyProgress: "تقدم الولاء",
    orders: "طلبات",
    rewardAvailable: "مكافأة متاحة!",
    useReward: "استخدام",
    rewardActivated: "تم تفعيل المكافأة",
    kitchenNote: "ملاحظة للمطبخ",
    kitchenNotePlaceholder: "بدون فلفل، تسوية متوسطة…",
    restaurantClosedBtn: "المطعم مغلق",
    sending: "جارٍ الإرسال…",
    orderBtn: "إرسال الطلب",
    selectTableToOrder: "اختر طاولتك لتأكيد الطلب",
    chooseTableCall: "استدعاء النادل — رقم الطاولة؟",
    chooseTableBill: "طلب الفاتورة — رقم الطاولة؟",
    chooseTableDesc: "حدد رقم طاولتك لإبلاغ النادل فوراً.",
    allCategories: "الكل",
    searchPlaceholder: "ابحث عن طبق…",
    noSearchResults: "لا توجد أطباق تطابق بحثك.",
    clearSearch: "مسح",
    inStock: "متوفر",
    lowStock: "آخر الحصص",
    openNow: "مفتوح",
    closedNow: "مغلق",
    loyaltyActive: "الولاء مفعّل",
    deliveryLabel: "توصيل",
    myCart: "سلتي",
    viewCart: "عرض السلة",
    lightMode: "تفعيل الوضع الفاتح",
    darkMode: "تفعيل الوضع الداكن",
  },
  nav: {
    spaces: "المساحات",
    clientSide: "جانب العملاء",
    clientMenu: "قائمة العملاء",
    printableMenu: "القائمة القابلة للطباعة",
    platform: "المنصة",
    admin: "الطلبات والإدارة",
    server: "خدمة الصالة",
    kitchen: "شاشة المطبخ",
    cashier: "الكاشير",
    qrCodes: "رموز QR للطاولات",
    ops: "العمليات",
    administration: "الإدارة",
    kdsTitle: "شاشة المطبخ (KDS)",
    serverTitle: "الخدمة والطاولات",
    adminTitle: "الطلبات المباشرة",
  },
  admin: {
    heading: "الطلبات والكاشير",
    subheading: "متابعة الطاولات مباشرة، التحصيل السريع وإدارة قائمة المطعم",
    activeOrders: "الطلبات النشطة",
    todayTotal: "إجمالي اليوم",
    served: "تم تقديمها",
    offlineBanner: "وضع عدم الاتصال. سيتم إرسال تغييراتك عند عودة الشبكة.",
    pendingSync: "تعديل(ات) بانتظار المزامنة.",
    syncBtn: "مزامنة",
    tabs: {
      direct: "الخدمة الجارية",
      historique: "السجل",
      menu: "القائمة",
      boutique: "المتجر",
      promos: "الخصومات والولاء",
      rapports: "التقارير",
      equipe: "الفريق",
      abonnement: "اشتراكي",
    },
    filters: {
      toutes: "الكل",
      en_attente: "قيد الانتظار",
      paye: "مدفوع",
      servie: "تم التقديم",
      annulee: "ملغى",
    },
    emptyOrders: "لا توجد طلبات حالية لهذا التصفية.",
    emptyHistory: "لا توجد طلبات في السجل.",
    markPreparing: "قيد التحضير",
    markServed: "تم التقديم",
    reopen: "إعادة فتح",
    collect: "تحصيل",
    cancelOrder: "إلغاء",
  },
  equipe: {
    heading: "إدارة الفريق",
    subheading: "أنشئ حسابات المطبخ والنادل والكاشير وتحكم في رموز PIN وحالة الحسابات.",
    addMember: "إضافة موظف",
    fullName: "الاسم الكامل",
    email: "البريد الإلكتروني",
    password: "كلمة المرور الأولية (8 أحرف على الأقل)",
    phoneOptional: "الهاتف (اختياري)",
    pinOptional: "رمز PIN من 4 أرقام (اختياري)",
    role: "الدور",
    roles: {
      CUISINE: "المطبخ",
      SERVEUR: "نادل",
      CAISSIER: "كاشير",
    },
    createBtn: "إنشاء الحساب",
    creatingBtn: "جارٍ الإنشاء…",
    statusActive: "نشط",
    statusSuspended: "معلّق",
    pinConfigured: "PIN مفعّل",
    noPin: "بدون PIN",
    activate: "تفعيل",
    suspend: "تعليق",
    setPin: "تعيين PIN",
    changePin: "تغيير PIN",
    savePin: "حفظ الرمز",
    removeMember: "إزالة",
    emptyTeam: "لم تتم إضافة أي موظف بعد.",
    activityTitle: "سجل النشاط الأخير",
    activityEmpty: "لا يوجد نشاط مسجّل بعد.",
    totalMembers: "الأعضاء",
    activeCount: "نشطون",
    suspendedCount: "معلّقون",
    pinCount: "PIN مفعّل",
    switchEmployeeBtn: "تبديل الموظف (PIN)",
    activeEmployee: "الموظف النشط",
    pinDialogTitle: "فتح سريع بالرمز (PIN)",
    pinDialogDesc: "أدخل رمزك الشخصي المكوّن من 4 أرقام.",
    pinInvalid: "رمز PIN غير صحيح أو الحساب معلّق.",
    pinClear: "مسح",
  },
  caisse: {
    heading: "الكاشير",
    subheading: "الطلبات بانتظار الدفع، محدثة مباشرة.",
    reports: "التقارير المالية",
    toCollect: "المبلغ المطلوب تحصيله",
    pendingOrders: "طلبات قيد الانتظار",
    collectedToday: "المحصّل اليوم",
    allCollected: "تم تحصيل جميع الطلبات.",
    paidLabel: "المدفوع",
    remainingLabel: "المتبقي",
    partialPayment: "دفع جزئي",
    paymentRefused: "تم رفض الدفع",
    changeTable: "تغيير الطاولة",
    splitBill: "تقسيم الفاتورة",
    cashIn: "تحصيل",
  },
  serveur: {
    heading: "خدمة الصالة والطاولات",
    subheading: "متابعة الطلبات وتقديمها للطاولات بسرعة",
    empty: "لا توجد طلبات نشطة في الصالة.",
  },
  cuisine: {
    heading: "شاشة المطبخ (KDS)",
    subheading: "إدارة التذاكر مباشرة: الطلبات الجديدة، التحضير والأطباق الجاهزة",
    newOrders: "طلبات جديدة",
    preparing: "قيد التحضير",
    ready: "جاهزة",
    startBtn: "بدء التحضير",
    readyBtn: "جاهز",
    emptyColumn: "لا توجد طلبات",
  },
  plateforme: {
    heading: "المنصة",
    subheading: "جميع المطاعم المشتركة في Dalbo QR.",
    restaurants: "المطاعم",
    activeSubs: "اشتراكات نشطة",
    inTrial: "فترة تجريبية",
    pendingDemands: "طلبات بانتظار المراجعة",
    processedVolume: "حجم المبيعات",
    pendingSectionTitle: "طلبات الاشتراك المعلقة",
    pendingSectionDesc: "اعتمد بنقرة واحدة لتفعيل الباقة وتمديد الصلاحية (+30 يوماً أو +سنة).",
    noPendingDemands: "لا توجد طلبات اشتراك معلقة حالياً.",
    whatsappManager: "واتساب المدير",
    notePlaceholder: "ملاحظة داخلية / السبب (اختياري)",
    validateLabel: "اعتماد",
    refuseLabel: "رفض",
    recentHistory: "السجل الأخير",
    addRestoPlaceholder: "اسم المطعم الجديد",
    phonePlaceholder: "الهاتف",
    addBtn: "إضافة",
    planLabel: "الباقة",
    expiresLabel: "تنتهي في",
    ordersCount: "طلبات",
    accountsCount: "حسابات",
    shopOnline: "المتجر مفعل",
    shopDisabled: "المتجر معطل",
    shopBtn: "المتجر",
    menuBtn: "القائمة",
  },
  abonnement: {
    currentTitle: "الاشتراك الحالي",
    plan: "الباقة",
    cycle: "الدورة",
    expiry: "تاريخ الانتهاء",
    subscribeTitle: "الاشتراك أو تجديد الباقة",
    subscribeSubtitle: "تفعيل سريع من فريق Dalbo QR بعد استلام إيصال الدفع عبر واتساب",
    paymentModeLabel: "طريقة الدفع",
    officialNumberLabel: "الرقم الرسمي لـ Dalbo QR",
    cashNumberLabel: "الدفع نقداً — تواصل معنا عبر واتساب لتنسيق الاستلام",
    exactAmount: "المبلغ المطلوب دفعه",
    txRefLabel: "رمز / مرجع المعاملة",
    payerPhoneLabel: "هاتف الدافع",
    submitBtn: "حفظ الطلب وإرسال الإيصال عبر واتساب",
    submitting: "جارٍ الحفظ…",
    successTitle: "تم حفظ طلبك بنجاح!",
    whatsappBtn: "إرسال الإيصال عبر واتساب",
    historyTitle: "سجل طلباتي",
    noHistory: "لا توجد طلبات اشتراك مسجلة حتى الآن.",
    resendWhatsapp: "إرسال الإيصال عبر واتساب",
  },
};

const EN: Dictionnaire = {
  common: {
    home: "Home",
    login: "Sign in",
    logout: "Sign out",
    freeTrial: "Free trial",
    createRestaurant: "Create my restaurant",
    seeDemo: "See demo",
    add: "Add",
    cancel: "Cancel",
    confirm: "Confirm",
    copy: "Copy",
    copied: "Copied",
    print: "Print",
    printTicket: "Print receipt",
    close: "Close",
    loading: "Loading…",
    online: "Online",
    offline: "Offline",
    liveActive: "Live sync active",
    connecting: "Connecting…",
    refresh: "Refresh",
    optional: "optional",
    total: "Total",
    subtotal: "Subtotal",
    discount: "Discount",
    table: "Table",
    validate: "Approve",
    refuse: "Reject",
    back: "Back",
    restaurantSpace: "Staff portal",
    viewClientQr: "QR Menu View",
    soldOut: "Sold out",
    stockLeft: "left",
    recommended: "Recommended",
    noCommitment: "No commitment",
    perMonth: "/ month",
    perYear: "/ year",
    free: "Free",
    days: "days",
    monthly: "Monthly",
    annual: "Annual",
    twoMonthsFree: "2 months free",
    soundOn: "Sound on",
    soundOff: "Muted",
    receipt: "Receipt",
    pay: "Pay",
    note: "Note",
  },
  landing: {
    heroEyebrow: "Built for Djibouti restaurants",
    heroTitle: "The QR menu that runs your entire restaurant.",
    heroSubtitle:
      "Digital menu, table ordering, kitchen display, floor service and POS synced in real time. Priced in FDJ with D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay or cash.",
    features: {
      qrTitle: "Table QR Menu",
      qrText: "Guests scan, browse and order without waiting.",
      liveTitle: "Live Orders",
      liveText: "Every order arrives instantly with an audio alert.",
      kitchenTitle: "Kitchen Display",
      kitchenText: "New, preparing, ready: your kitchen stays on track at a glance.",
      teamTitle: "Team & Roles",
      teamText: "Waiters, kitchen, cashiers: dedicated screens and permissions.",
      payTitle: "7 Djibouti Payments",
      payText: "D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay and cash.",
      cashTitle: "POS & Reports",
      cashText: "Split bills, 58/80mm/PDF receipts and Excel/PDF exports.",
    },
    pricingTitle: "Simple pricing",
    pricingSubtitle: "Start free for 14 days, no credit card or commitment.",
    trialName: "Trial",
    trialDesc: "Try Dalbo QR live in your restaurant before subscribing.",
    trialCta: "Start free trial",
    trialPoints: [
      "Full access for 14 days",
      "Unlimited QR menu & table QR codes",
      "Table orders, kitchen, floor and POS",
      "D-Money, Waafi & cash payments",
    ],
    essentialName: "Essential",
    essentialDesc: "Everything you need to digitize dining and get paid fast.",
    essentialBadgeAnnual: "2 months free — save 10,000 FDJ",
    essentialCta: "Choose Essential",
    essentialPoints: [
      "Unlimited QR menu & printable PDF menu",
      "Real-time table orders with sound alerts",
      "Kitchen screen, floor service & POS",
      "Thermal receipts 58mm / 80mm / PDF",
      "D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay & cash",
      "Real-time waiter calls & dish stock tracking",
    ],
    proName: "Pro",
    proDesc: "Track sales, reward loyal guests and sell online.",
    proBadgeAnnual: "2 months free — save 16,000 FDJ",
    proCta: "Choose Pro",
    proPoints: [
      "Everything in Essential",
      "Financial reports & Excel (CSV) / PDF export",
      "Bill splitting & change table",
      "Promo codes & phone-based loyalty rewards",
      "Online store (takeout & delivery)",
      "Options/extras, auto hours & offline queue",
    ],
    orAnnualPrefix: "Or",
    paymentNote: "Pay with D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay or cash",
    whatsappActivation: "Fast activation on WhatsApp at",
    footer: "Dalbo QR — Djibouti",
  },
  auth: {
    backHome: "Home",
    titleLogin: "Sign in",
    titleForgot: "Forgot password",
    titleOtp: "Verify code",
    titleFirstAdmin: "Create admin account",
    firstAdminHint: "First setup: this account manages the entire platform.",
    otpHint: "Enter the 6-digit code sent to",
    fullName: "Full name",
    email: "Email",
    password: "Password",
    otpCode: "6-digit OTP code",
    newPassword: "New password (min. 8 characters)",
    pleaseWait: "Please wait…",
    sendCode: "Send code / link",
    validatePassword: "Verify & update password",
    createAndLogin: "Create & sign in",
    submitLogin: "Sign in",
    resendCode: "Resend code by email",
    forgotPassword: "Forgot password?",
    backToLogin: "Back to sign in",
    newRestaurantPrompt: "New restaurant?",
    createAccount: "Create my account",
  },
  inscription: {
    title: "Create my restaurant",
    subtitle: "14-day free trial, no credit card needed.",
    restaurantLegend: "Restaurant",
    restaurantName: "Restaurant name",
    phone: "Phone",
    address: "Address / neighborhood",
    managerLegend: "Manager account",
    fullName: "Full name",
    email: "Email",
    passwordMin: "Password (min. 8 characters)",
    creating: "Creating…",
    submit: "Create my restaurant",
    alreadyRegistered: "Already registered?",
    login: "Sign in",
    successTitle: "Restaurant & account created",
    goToLogin: "Go to sign in",
  },
  menu: {
    qrBadge: "QR Menu",
    notFoundTitle: "Restaurant not found",
    notFoundDesc: "Check the QR code or ask your waiter.",
    subtitle: "Order from your table, pay by mobile, bank or cash.",
    closedTitle: "Restaurant currently closed",
    closedSuspended: "Online ordering is temporarily unavailable.",
    orderTracking: "Track your orders",
    orderNumber: "Order",
    cancelledByResto: "Cancelled by the restaurant — you won't be charged.",
    callServer: "Call waiter",
    requestBill: "Request bill",
    serverCooldown: "Waiter",
    billCooldown: "Bill",
    yourTable: "Your table",
    tableSelected: "selected",
    selectTablePrompt: "Select the number shown on your table.",
    offers: "Special offers",
    lastDay: "Last day",
    validUntil: "Valid until",
    noDishInCategory: "No dishes in this category.",
    optionsAvailable: "Sizes / extras available",
    orderConfirmedTitle: "confirmed",
    kitchenNotified: "The kitchen has been notified.",
    downloadReceipt: "Download / Print receipt",
    viewOrder: "View my order",
    yourOrder: "Your order",
    noTableSelected: "No table selected",
    paymentMethod: "Payment method",
    payWith: "Pay with",
    merchantAccount: "Merchant account / number",
    restaurantNumber: "Restaurant number",
    accountHolder: "Account holder",
    phonePlaceholder: "Your phone number (e.g. 77 12 34 56)",
    refPlaceholder: "Transaction code / reference",
    promoCode: "Promo code",
    apply: "Apply",
    verifying: "Checking…",
    promoApplied: "applied",
    loyaltyPhone: "Phone (Loyalty)",
    verify: "Check",
    loyaltyProgress: "Loyalty progress",
    orders: "orders",
    rewardAvailable: "reward(s) available!",
    useReward: "Use reward",
    rewardActivated: "Reward applied",
    kitchenNote: "Kitchen note",
    kitchenNotePlaceholder: "No spice, medium rare…",
    restaurantClosedBtn: "Restaurant closed",
    sending: "Sending…",
    orderBtn: "Place order",
    selectTableToOrder: "Select your table to order",
    chooseTableCall: "Call waiter — Table?",
    chooseTableBill: "Request bill — Table?",
    chooseTableDesc: "Pick your table number to notify the waiter right away.",
    allCategories: "All",
    searchPlaceholder: "Search a dish…",
    noSearchResults: "No dishes match your search.",
    clearSearch: "Clear",
    inStock: "In stock",
    lowStock: "Low stock",
    openNow: "Open",
    closedNow: "Closed",
    loyaltyActive: "Loyalty active",
    deliveryLabel: "Delivery",
    myCart: "My cart",
    viewCart: "View cart",
    lightMode: "Switch to light mode",
    darkMode: "Switch to dark mode",
  },
  nav: {
    spaces: "Workspaces",
    clientSide: "Customer view",
    clientMenu: "Customer menu",
    printableMenu: "Printable menu",
    platform: "Platform",
    admin: "Orders & management",
    server: "Floor service",
    kitchen: "Kitchen screen",
    cashier: "Cashier POS",
    qrCodes: "Table QR codes",
    ops: "Operations",
    administration: "Administration",
    kdsTitle: "Kitchen Display (KDS)",
    serverTitle: "Service & Tables",
    adminTitle: "Live Orders",
  },
  admin: {
    heading: "Orders & POS",
    subheading: "Live table tracking, fast checkout and menu management",
    activeOrders: "Active orders",
    todayTotal: "Today's total",
    served: "Served",
    offlineBanner: "Offline mode. Changes will sync automatically when back online.",
    pendingSync: "change(s) waiting to sync.",
    syncBtn: "Sync now",
    tabs: {
      direct: "Live orders",
      historique: "History",
      menu: "Menu",
      boutique: "Store",
      promos: "Promos & Loyalty",
      rapports: "Reports",
      equipe: "Team",
      abonnement: "My subscription",
    },
    filters: {
      toutes: "All",
      en_attente: "Pending",
      paye: "Paid",
      servie: "Served",
      annulee: "Cancelled",
    },
    emptyOrders: "No active orders for this filter.",
    emptyHistory: "No orders in history.",
    markPreparing: "Preparing",
    markServed: "Mark served",
    reopen: "Reopen",
    collect: "Checkout",
    cancelOrder: "Cancel",
  },
  equipe: {
    heading: "Team management",
    subheading: "Create Kitchen, Waiter and Cashier logins, manage PIN codes and account status.",
    addMember: "Add employee",
    fullName: "Full name",
    email: "Email login",
    password: "Initial password (min. 8 chars)",
    phoneOptional: "Phone (optional)",
    pinOptional: "4-digit PIN (optional)",
    role: "Role",
    roles: {
      CUISINE: "Kitchen",
      SERVEUR: "Waiter",
      CAISSIER: "Cashier",
    },
    createBtn: "Create access",
    creatingBtn: "Creating…",
    statusActive: "Active",
    statusSuspended: "Suspended",
    pinConfigured: "PIN set",
    noPin: "No PIN",
    activate: "Activate",
    suspend: "Suspend",
    setPin: "Set PIN",
    changePin: "Change PIN",
    savePin: "Save PIN",
    removeMember: "Remove",
    emptyTeam: "No team members added yet.",
    activityTitle: "Recent activity log",
    activityEmpty: "No activity recorded yet.",
    totalMembers: "Members",
    activeCount: "Active",
    suspendedCount: "Suspended",
    pinCount: "PINs active",
    switchEmployeeBtn: "Switch employee (PIN)",
    activeEmployee: "Active employee",
    pinDialogTitle: "Quick PIN unlock",
    pinDialogDesc: "Enter your personal 4-digit code.",
    pinInvalid: "Invalid PIN or suspended account.",
    pinClear: "Clear",
  },
  caisse: {
    heading: "Cashier POS",
    subheading: "Unpaid orders updated in real time.",
    reports: "Financial reports",
    toCollect: "To collect",
    pendingOrders: "Pending orders",
    collectedToday: "Collected today",
    allCollected: "All orders are paid.",
    paidLabel: "Paid",
    remainingLabel: "Remaining",
    partialPayment: "Partial payment",
    paymentRefused: "Payment declined",
    changeTable: "Change table",
    splitBill: "Split bill",
    cashIn: "Checkout",
  },
  serveur: {
    heading: "Floor Service & Tables",
    subheading: "Mobile ordering, checkout and table service",
    empty: "No active table orders.",
  },
  cuisine: {
    heading: "Kitchen Display (KDS)",
    subheading: "Live ticket flow: new orders, preparing and ready dishes",
    newOrders: "New orders",
    preparing: "Preparing",
    ready: "Ready",
    startBtn: "Start",
    readyBtn: "Ready",
    emptyColumn: "No orders",
  },
  plateforme: {
    heading: "Platform",
    subheading: "All restaurants subscribed to Dalbo QR.",
    restaurants: "Restaurants",
    activeSubs: "Active subs",
    inTrial: "On trial",
    pendingDemands: "Pending requests",
    processedVolume: "Processed volume",
    pendingSectionTitle: "Pending subscription requests",
    pendingSectionDesc: "Approve in 1 click to activate the plan and extend expiry (+30d or +1y).",
    noPendingDemands: "No pending subscription requests right now.",
    whatsappManager: "WhatsApp manager",
    notePlaceholder: "Internal note / reason (optional)",
    validateLabel: "Approve",
    refuseLabel: "Reject",
    recentHistory: "Recent history",
    addRestoPlaceholder: "New restaurant name",
    phonePlaceholder: "Phone",
    addBtn: "Add",
    planLabel: "Plan",
    expiresLabel: "Expires",
    ordersCount: "orders",
    accountsCount: "accounts",
    shopOnline: "Store active",
    shopDisabled: "Store disabled",
    shopBtn: "Store",
    menuBtn: "Menu",
  },
  abonnement: {
    currentTitle: "Current subscription",
    plan: "Plan",
    cycle: "Billing cycle",
    expiry: "Expiration date",
    subscribeTitle: "Subscribe or renew plan",
    subscribeSubtitle: "Fast activation by Dalbo QR team after WhatsApp receipt",
    paymentModeLabel: "Payment method",
    officialNumberLabel: "Official Dalbo QR number",
    cashNumberLabel: "Cash payment — message us on WhatsApp to arrange pickup",
    exactAmount: "Exact amount due",
    txRefLabel: "Transaction code / reference",
    payerPhoneLabel: "Payer phone",
    submitBtn: "Save request & send receipt on WhatsApp",
    submitting: "Saving…",
    successTitle: "Request saved successfully!",
    whatsappBtn: "Send receipt on WhatsApp",
    historyTitle: "My request history",
    noHistory: "No subscription requests yet.",
    resendWhatsapp: "Send WhatsApp receipt",
  },
};

const SO: Dictionnaire = {
  common: {
    home: "Bogga hore",
    login: "Gal",
    logout: "Ka bax",
    freeTrial: "Tijaabo bilaash ah",
    createRestaurant: "Samee maqaayaddayda",
    seeDemo: "Arag tusaale",
    add: "Ku dar",
    cancel: "Jooji",
    confirm: "Xaqiiji",
    copy: "Koobiyee",
    copied: "La koobiyeeyay",
    print: "Daabac",
    printTicket: "Daabac rasiidka",
    close: "Xir",
    loading: "Waa la soo rarayaa…",
    online: "Khadka ku jira",
    offline: "Khadka ka maqan",
    liveActive: "Toos u shaqeynaya",
    connecting: "Waa lagu xirayaa…",
    refresh: "Cusboonaysii",
    optional: "ikhtiyaari",
    total: "Wadarta",
    subtotal: "Wadarta hoose",
    discount: "Qiimo dhimis",
    table: "Miis",
    validate: "Ansixi",
    refuse: "Diid",
    back: "Dib u noqo",
    restaurantSpace: "Qaybta maqaayadda",
    viewClientQr: "Arag menu-ga QR",
    soldOut: "Wuu dhammaaday",
    stockLeft: "hadhay",
    recommended: "Lagula talinayo",
    noCommitment: "Shuruud la'aan",
    perMonth: "/ bishii",
    perYear: "/ sannadkii",
    free: "Bilaash",
    days: "maalmood",
    monthly: "Bille",
    annual: "Sannadle",
    twoMonthsFree: "2 bilood bilaash ah",
    soundOn: "Codka furan",
    soundOff: "Aamusan",
    receipt: "Rasiid",
    pay: "Bixi",
    note: "Fiiro gaar ah",
  },
  landing: {
    heroEyebrow: "Maqaayadaha Jabuuti",
    heroTitle: "Menu QR oo socodsiiya maqaayaddaada oo dhan.",
    heroSubtitle:
      "Menu dijitaal ah, dalabyada miiska, jikada, adeegga iyo khasnadda oo si toos ah u wada shaqeeya. Qiimaha FDJ, lacag bixinta D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay ama kaash.",
    features: {
      qrTitle: "Menu QR miis kasta",
      qrText: "Macaamiishaadu way iskaanka, doortaan oo dalbadaan sugitaan la'aan.",
      liveTitle: "Dalabyo toos ah",
      liveText: "Dalab kasta wuxuu ku soo gaaraa isla markiiba isagoo wata cod digniin.",
      kitchenTitle: "Shaashadda jikada",
      kitchenText: "Cusub, diyaarin, diyaar: jikadu wax walba si fudud ayay ula socotaa.",
      teamTitle: "Kooxda iyo xilalka",
      teamText: "Adeegayaasha, jikada, khasnadaha: qof walba meel u gaar ah.",
      payTitle: "7 hab lacag bixin",
      payText: "D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay iyo kaash.",
      cashTitle: "Khasnad & warbixin",
      cashText: "Qaybinta biilka, rasiidyada 58/80mm/PDF iyo Excel/PDF.",
    },
    pricingTitle: "Qiimo fudud",
    pricingSubtitle: "Ku bilow bilaash 14 maalmood, kaar bangi iyo shuruud la'aan.",
    trialName: "Tijaabo",
    trialDesc: "Ku tijaabi Dalbo QR maqaayaddaada ka hor intadan iska diiwaangelin.",
    trialCta: "Bilow tijaabada bilaashka ah",
    trialPoints: [
      "Isticmaal buuxa 14 maalmood",
      "Menu QR aan xadidnayn & QR miis kasta",
      "Dalabyada miiska, jikada, hoolka iyo khasnadda",
      "Lacag bixinta D-Money, Waafi & kaash",
    ],
    essentialName: "Aasaasi",
    essentialDesc: "Wax walba oo aad u baahan tahay si aad maqaayaddaada u casriyeyso.",
    essentialBadgeAnnual: "2 bilood bilaash — badbaadi 10,000 FDJ",
    essentialCta: "Dooro Aasaasi",
    essentialPoints: [
      "Menu QR aan xadidnayn & PDF la daabici karo",
      "Dalabyada miiska oo toos ah leh digniin cod",
      "Shaashadda jikada, adeegga iyo khasnadda",
      "Rasiidyada 58mm / 80mm / PDF",
      "D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay & kaash",
      "Wicitaanka adeegaha & tirinta kaydka cuntooyinka",
    ],
    proName: "Pro",
    proDesc: "La soco iibka, abaalmari macaamiisha oo ku iibi khadka.",
    proBadgeAnnual: "2 bilood bilaash — badbaadi 16,000 FDJ",
    proCta: "Dooro Pro",
    proPoints: [
      "Waxaa ku jira dhammaan Aasaasi",
      "Warbixinnada maaliyadda & Excel (CSV) / PDF",
      "Qaybinta biilka & beddelidda miiska",
      "Koodhadhka qiimo dhimista & barnaamijka daacadnimada",
      "Dukaan khadka ah (qaadasho & geyn)",
      "Ikhtiyaaro dheeraad ah & shaqeyn internet la'aan",
    ],
    orAnnualPrefix: "Ama",
    paymentNote: "Ku bixi D-Money, Waafi, CAC Pay, SabaPay, EAB, BCI Pay ama kaash",
    whatsappActivation: "Hawl-gelin degdeg ah WhatsApp",
    footer: "Dalbo QR — Jabuuti",
  },
  auth: {
    backHome: "Bogga hore",
    titleLogin: "Gal",
    titleForgot: "Ma illowday erayga sirta ah?",
    titleOtp: "Xaqiiji koodhka",
    titleFirstAdmin: "Samee akoonka maamulka",
    firstAdminHint: "Rakibaadda hore: akoonkan ayaa maamulaya nidaamka oo dhan.",
    otpHint: "Geli koodhka 6-da god ah ee loo diray",
    fullName: "Magaca oo buuxa",
    email: "Iimayl",
    password: "Erayga sirta ah",
    otpCode: "Koodhka OTP (6 god)",
    newPassword: "Eray sir cusub (ugu yaraan 8 xaraf)",
    pleaseWait: "Sug…",
    sendCode: "Dir koodhka / xiriiriyaha",
    validatePassword: "Xaqiiji oo beddel erayga sirta ah",
    createAndLogin: "Samee oo gal",
    submitLogin: "Gal",
    resendCode: "Dib u dir koodhka",
    forgotPassword: "Ma illowday erayga sirta ah?",
    backToLogin: "Ku noqo gelitaanka",
    newRestaurantPrompt: "Maqaayad cusub?",
    createAccount: "Samee akoonkayga",
  },
  inscription: {
    title: "Samee maqaayaddayda",
    subtitle: "Tijaabo bilaash ah 14 maalmood, kaar bangi la'aan.",
    restaurantLegend: "Maqaayadda",
    restaurantName: "Magaca maqaayadda",
    phone: "Telefoon",
    address: "Cinwaanka / xaafadda",
    managerLegend: "Akoonka maareeyaha",
    fullName: "Magaca oo buuxa",
    email: "Iimayl",
    passwordMin: "Erayga sirta ah (ugu yaraan 8 xaraf)",
    creating: "Waa la samaynayaa…",
    submit: "Samee maqaayaddayda",
    alreadyRegistered: "Horay miyaad isku diiwaangelisay?",
    login: "Gal",
    successTitle: "Maqaayadda iyo akoonka waa la sameeyay",
    goToLogin: "Tag gelitaanka",
  },
  menu: {
    qrBadge: "Menu QR",
    notFoundTitle: "Maqaayadda lama helin",
    notFoundDesc: "Hubi QR code-ka ama weydii adeegaha.",
    subtitle: "Ka dalbo miiskaaga, ku bixi mobile, bangi ama kaash.",
    closedTitle: "Maqaayaddu hadda way xiran tahay",
    closedSuspended: "Dalabyada khadka si ku meel gaar ah looma heli karo.",
    orderTracking: "La soco dalabyadaada",
    orderNumber: "Dalab",
    cancelledByResto: "Maqaayaddu way joojisay — wax lagaa qaadi maayo.",
    callServer: "Wac adeegaha",
    requestBill: "Codso biilka",
    serverCooldown: "Adeegaha",
    billCooldown: "Biilka",
    yourTable: "Miiskaaga",
    tableSelected: "la doortay",
    selectTablePrompt: "Dooro lambarka ku qoran miiskaaga.",
    offers: "Dalabyada gaarka ah",
    lastDay: "Maalintii u dambeysay",
    validUntil: "Shaqaynaya ilaa",
    noDishInCategory: "Qaybtan cunto kuma jirto.",
    optionsAvailable: "Cabbirro / waxyaabo dheeraad ah",
    orderConfirmedTitle: "la xaqiijiyay",
    kitchenNotified: "Jikada waa la wargeliyay.",
    downloadReceipt: "Soo dejiso / Daabac rasiidka",
    viewOrder: "Eeg dalabkayga",
    yourOrder: "Dalabkaaga",
    noTableSelected: "Miis lama dooran",
    paymentMethod: "Habka lacag bixinta",
    payWith: "Ku bixi",
    merchantAccount: "Akoonka / lambarka ganacsiga",
    restaurantNumber: "Lambarka maqaayadda",
    accountHolder: "Magaca milkiilaha",
    phonePlaceholder: "Lambarkaaga telefoonka (tusaale 77 12 34 56)",
    refPlaceholder: "Koodhka / tixraaca lacag bixinta",
    promoCode: "Koodhka qiimo dhimista",
    apply: "Codso",
    verifying: "Hubin…",
    promoApplied: "la dabaqay",
    loyaltyPhone: "Telefoon (Daacadnimo)",
    verify: "Hubi",
    loyaltyProgress: "Horumarka daacadnimada",
    orders: "dalab",
    rewardAvailable: "abaalmarin diyaar ah!",
    useReward: "Isticmaal",
    rewardActivated: "Abaalmarinta waa la hawl-geliyay",
    kitchenNote: "Fiiro gaar ah jikada",
    kitchenNotePlaceholder: "Basbaas la'aan…",
    restaurantClosedBtn: "Maqaayaddu way xiran tahay",
    sending: "Waa la dirayaa…",
    orderBtn: "Dalbo",
    selectTableToOrder: "Dooro miiskaaga si aad u xaqiijiso",
    chooseTableCall: "Wac adeegaha — Miis?",
    chooseTableBill: "Codso biilka — Miis?",
    chooseTableDesc: "Dooro lambarka miiskaaga si adeegaha isla markiiba loo wargeliyo.",
    allCategories: "Dhammaan",
    searchPlaceholder: "Raadi cunto…",
    noSearchResults: "Ma jirto cunto u dhiganta raadintaada.",
    clearSearch: "Nadiifi",
    inStock: "Diyaar",
    lowStock: "In yar oo hadhay",
    openNow: "Furan",
    closedNow: "Xiran",
    loyaltyActive: "Daacadnimo shaqaynaysa",
    deliveryLabel: "Gaarsiin",
    myCart: "Dambiishayda",
    viewCart: "Eeg dambiisha",
    lightMode: "Daar habka iftiinka",
    darkMode: "Daar habka mugdiga",
  },
  nav: {
    spaces: "Qaybaha",
    clientSide: "Dhanka macaamiisha",
    clientMenu: "Menu-ga macaamiisha",
    printableMenu: "Menu la daabici karo",
    platform: "Nidaamka",
    admin: "Dalabyada & maamulka",
    server: "Adeegga hoolka",
    kitchen: "Shaashadda jikada",
    cashier: "Khasnadda",
    qrCodes: "QR code-yada miisaska",
    ops: "Hawlaha",
    administration: "Maamulka",
    kdsTitle: "Shaashadda Jikada (KDS)",
    serverTitle: "Adeegga & Miisaska",
    adminTitle: "Dalabyada tooska ah",
  },
  admin: {
    heading: "Dalabyada & Khasnadda",
    subheading: "La socoshada miisaska, lacag ururinta iyo maamulka menu-ga",
    activeOrders: "Dalabyada socda",
    todayTotal: "Wadarta maanta",
    served: "La adeegay",
    offlineBanner: "Khadka ka maqan. Waxqabadyadaada marka internetku soo noqdo ayaa la dirayaa.",
    pendingSync: "isbeddel sugaya diris.",
    syncBtn: "La jaanqaad",
    tabs: {
      direct: "Adeegga socda",
      historique: "Taariikhda",
      menu: "Menu",
      boutique: "Dukaanka",
      promos: "Qiimo dhimis & Daacadnimo",
      rapports: "Warbixinno",
      equipe: "Kooxda",
      abonnement: "Rukunkayga",
    },
    filters: {
      toutes: "Dhammaan",
      en_attente: "Sugaya",
      paye: "La bixiyay",
      servie: "La adeegay",
      annulee: "La joojiyay",
    },
    emptyOrders: "Dalab socda ma jiro.",
    emptyHistory: "Taariikh dalab ma jirto.",
    markPreparing: "Diyaarin",
    markServed: "U calaamadee adeegay",
    reopen: "Dib u fur",
    collect: "Qaado lacagta",
    cancelOrder: "Jooji",
  },
  equipe: {
    heading: "Maamulka kooxda",
    subheading: "Samee gelitaanka Jikada, Adeegaha iyo Khasnadda, maamul PIN-yada iyo xaaladaha.",
    addMember: "Ku dar shaqaale",
    fullName: "Magaca oo buuxa",
    email: "Iimaylka gelitaanka",
    password: "Erayga sirta ah (8 xaraf ugu yaraan)",
    phoneOptional: "Telefoon (ikhtiyaari)",
    pinOptional: "PIN 4 lambar ah (ikhtiyaari)",
    role: "Doorka",
    roles: {
      CUISINE: "Jikada",
      SERVEUR: "Adeegaha",
      CAISSIER: "Khasnadda",
    },
    createBtn: "Samee gelitaanka",
    creatingBtn: "Waa la samaynayaa…",
    statusActive: "Shaqaynaya",
    statusSuspended: "La hakiyay",
    pinConfigured: "PIN waa diyaar",
    noPin: "PIN la'aan",
    activate: "Hawl-geli",
    suspend: "Haki",
    setPin: "Deji PIN",
    changePin: "Beddel PIN",
    savePin: "Keydi PIN-ka",
    removeMember: "Ka saar",
    emptyTeam: "Wali shaqaale laguma darin.",
    activityTitle: "Diiwaanka dhaqdhaqaaqa dhow",
    activityEmpty: "Wali ma jiro dhaqdhaqaaq la diiwaangeliyay.",
    totalMembers: "Xubnaha",
    activeCount: "Shaqaynaya",
    suspendedCount: "La hakiyay",
    pinCount: "PIN diyaar ah",
    switchEmployeeBtn: "Beddel shaqaale (PIN)",
    activeEmployee: "Shaqaalaha firfircoon",
    pinDialogTitle: "Furid degdeg ah (PIN)",
    pinDialogDesc: "Geli koodhkaaga 4-ta lambar ah.",
    pinInvalid: "PIN khaldan ama akoon la hakiyay.",
    pinClear: "Nadiifi",
  },
  caisse: {
    heading: "Khasnadda",
    subheading: "Dalabyada sugaya lacag bixinta, si toos ah loo cusboonaysiiyo.",
    reports: "Warbixinnada maaliyadda",
    toCollect: "Lacagta sugaysa",
    pendingOrders: "Dalabyada sugaya",
    collectedToday: "La ururiyay maanta",
    allCollected: "Wax walba waa la bixiyay.",
    paidLabel: "La bixiyay",
    remainingLabel: "Hadhay",
    partialPayment: "Lacag bixin qayb ah",
    paymentRefused: "Lacag bixintii waa la diiday",
    changeTable: "Beddel miiska",
    splitBill: "Qaybi biilka",
    cashIn: "Qaado lacagta",
  },
  serveur: {
    heading: "Adeegga Hoolka & Miisaska",
    subheading: "Dalab qaadis, lacag qabasho iyo adeegga miiska",
    empty: "Dalab firfircoon kuma jiro hoolka.",
  },
  cuisine: {
    heading: "Shaashadda Jikada (KDS)",
    subheading: "Maamulka dalabyada tooska ah: cusub, diyaarin iyo diyaar",
    newOrders: "Dalabyo cusub",
    preparing: "Waa la diyaarinayaa",
    ready: "Diyaar",
    startBtn: "Bilow",
    readyBtn: "Diyaar",
    emptyColumn: "Dalab ma jiro",
  },
  plateforme: {
    heading: "Nidaamka",
    subheading: "Dhammaan maqaayadaha ku jira Dalbo QR.",
    restaurants: "Maqaayadaha",
    activeSubs: "Rukun firfircoon",
    inTrial: "Tijaabo ku jira",
    pendingDemands: "Codsiyada sugaya",
    processedVolume: "Wadarta iibka",
    pendingSectionTitle: "Codsiyada rukunka ee sugaya",
    pendingSectionDesc: "Ku ansixi hal gujin si loo furo xirmada (+30 maalmood ama +1 sano).",
    noPendingDemands: "Codsi rukun oo sugaya ma jiro.",
    whatsappManager: "WhatsApp maareeyaha",
    notePlaceholder: "Fiiro gaar ah (ikhtiyaari)",
    validateLabel: "Ansixi",
    refuseLabel: "Diid",
    recentHistory: "Taariikhdii u dambeysay",
    addRestoPlaceholder: "Magaca maqaayadda cusub",
    phonePlaceholder: "Telefoon",
    addBtn: "Ku dar",
    planLabel: "Xirmada",
    expiresLabel: "Dhammaadka",
    ordersCount: "dalab",
    accountsCount: "akoon",
    shopOnline: "Dukaanku wuu furan yahay",
    shopDisabled: "Dukaanku wuu xiran yahay",
    shopBtn: "Dukaanka",
    menuBtn: "Menu",
  },
  abonnement: {
    currentTitle: "Rukunka hadda",
    plan: "Xirmada",
    cycle: "Wareegga",
    expiry: "Taariikhda dhammaadka",
    subscribeTitle: "Rukun ama cusboonaysii xirmada",
    subscribeSubtitle: "Hawl-gelin degdeg ah kadib rasiidka WhatsApp",
    paymentModeLabel: "Habka lacag bixinta",
    officialNumberLabel: "Lambarka rasmiga ah ee Dalbo QR",
    cashNumberLabel: "Kaash — nagala soo xiriir WhatsApp si aan u ballanno",
    exactAmount: "Lacagta saxda ah ee la bixinayo",
    txRefLabel: "Koodhka / tixraaca lacag bixinta",
    payerPhoneLabel: "Telefoonka bixiyaha",
    submitBtn: "Kaydi codsiga & u dir rasiidka WhatsApp",
    submitting: "Waa la kaydinayaa…",
    successTitle: "Codsigaaga waa la kaydiyay!",
    whatsappBtn: "U dir rasiidka WhatsApp",
    historyTitle: "Taariikhda codsiyadayda",
    noHistory: "Weli codsi rukun lama diiwaangelin.",
    resendWhatsapp: "U dir rasiidka WhatsApp",
  },
};

const DICTIONNAIRES: Record<Langue, Dictionnaire> = { fr: FR, ar: AR, en: EN, so: SO };

type I18nContextValue = {
  lang: Langue;
  dir: "ltr" | "rtl";
  setLang: (lang: Langue) => void;
  t: Dictionnaire;
};

const I18nContext = createContext<I18nContextValue>({
  lang: "fr",
  dir: "ltr",
  setLang: () => {},
  t: FR,
});

function appliquerDocument(lang: Langue) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Langue>("fr");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as Langue | null;
      if (saved === "fr" || saved === "ar" || saved === "en" || saved === "so") {
        setLangState(saved);
        appliquerDocument(saved);
        return;
      }
    } catch {
      /* ignore */
    }
    appliquerDocument("fr");
  }, []);

  const setLang = useCallback((nouvelle: Langue) => {
    setLangState(nouvelle);
    appliquerDocument(nouvelle);
    try {
      window.localStorage.setItem(STORAGE_KEY, nouvelle);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      setLang,
      t: DICTIONNAIRES[lang],
    }),
    [lang, setLang],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
