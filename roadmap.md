# Menu QR Restaurant — feuille de route

## Fait

- [x] Base de données temps réel (catégories, plats, commandes, lignes) + données de démo
- [x] Design system épicé (terre cuite / safran) + polices
- [x] Vue Client mobile-first : carte par catégories, table, panier, paiement D-Money / Waafi / espèces
- [x] Vue Administration : commandes temps réel, bip sonore, table, total, statut paiement, marquer servie
- [x] Numérotation séquentielle des commandes
- [x] Historique regroupé par table + filtres En attente / Payé / Servi / Annulée
- [x] Admin : changement de statut et annulation (avec confirmation) depuis l'historique
- [x] Client : suivi et notifications temps réel du statut, message clair en cas d'annulation
- [x] Admin hors ligne : cache local, file d'attente persistante, indicateurs, resynchronisation
      automatique sans doublons et rechargement de l'état serveur
- [x] Vue Serveur (/serveur) : commandes par table, marquer servie / annuler, synchro temps réel
- [x] Admin — onglet Menu : ajout de plats (nom, description, prix DJF, catégorie, image URL),
      liste par catégorie, disponibilité, suppression avec confirmation
- [x] Écran Cuisine (/cuisine) : 3 colonnes Nouvelles / En préparation / Prêtes, compteurs,
      chronomètre avec alertes orange puis rouge, gros boutons tactiles, statut « prete » en base,
      notification à la vue serveur quand une commande est prête
- [x] SaaS : accueil public, inscription libre, /plateforme, /caisse, QR par restaurant, /r/<slug>
- [x] Boutique en ligne /restaurant/<slug> : retrait/livraison, onglet Boutique, QR boutique, activation par la plateforme
- [ ] Espace client (compte, historique, adresses, favoris)
- [ ] Durcir le suivi client des commandes (lecture publique encore large)
