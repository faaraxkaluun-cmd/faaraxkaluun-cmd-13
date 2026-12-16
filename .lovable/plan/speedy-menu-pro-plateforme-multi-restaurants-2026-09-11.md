# Speedy Menu Pro — plateforme multi-restaurants

Transformer l'application actuelle (un seul restaurant, tout public) en plateforme avec plusieurs
restaurants, comptes employés et accès strictement cloisonnés — sans rien perdre des fonctions
existantes (carte QR, commande, serveur, cuisine, paiements, carte imprimable).

## 1. Base de données

Nouvelle table **restaurants** : nom, logo, téléphone, adresse, slug (pour l'adresse du QR),
statut d'abonnement (actif / essai / expiré), date de création.

Nouvelle table **profiles** liée aux comptes de connexion : nom complet, rôle, restaurant, actif,
date de création. Rôles : SUPER_ADMIN, ADMIN_RESTAURANT, SERVEUR, CUISINE, CAISSIER.

Migration douce : création d'un restaurant « Chez Ber-Lula » et rattachement de **toutes** les
données existantes (catégories, plats, commandes, lignes de commande, paiements). Aucune donnée
supprimée.

Chaque table métier reçoit un rattachement au restaurant, obligatoire une fois les données
existantes migrées.

## 2. Règles d'accès

Fonctions de sécurité côté base : `is_super_admin()`, `get_auth_restaurant_id()`,
`has_role(role)` — utilisées par toutes les règles.

- SUPER_ADMIN : accès à tout.
- Autres rôles connectés : uniquement les données de leur restaurant, et seulement si leur compte
  est actif.
- Public (client au QR, non connecté) : peut lire la carte (catégories, plats disponibles) du
  restaurant demandé, créer une commande et ses lignes pour ce restaurant, et suivre ses propres
  commandes. Il ne peut plus lire les commandes des autres ni modifier le menu.
- Les règles publiques trop larges d'aujourd'hui (modification/suppression des plats par tous,
  lecture de toutes les commandes) sont remplacées.

## 3. Connexion

Page `/auth` : e-mail, mot de passe, bouton Connexion, lien « Mot de passe oublié ».
Page `/reset-password` pour choisir un nouveau mot de passe.
Déconnexion sécurisée depuis chaque espace de travail.

Après connexion, redirection selon le rôle :

- SUPER_ADMIN → `/plateforme`
- ADMIN_RESTAURANT → `/admin`
- SERVEUR → `/serveur`
- CUISINE → `/cuisine`
- CAISSIER → `/caisse`

Les pages `/admin`, `/serveur`, `/cuisine`, `/caisse`, `/plateforme` deviennent protégées : sans
session on est renvoyé vers la connexion, et un rôle sans droit sur une page est renvoyé vers son
propre espace. Compte désactivé = accès refusé avec message clair.

## 4. Nouvelles pages

**`/plateforme` (SUPER_ADMIN)** : liste des restaurants avec statut d'abonnement, nombre de
commandes, création d'un restaurant, modification des infos et du statut, accès à l'admin d'un
restaurant.

**`/caisse` (CAISSIER, aussi ADMIN_RESTAURANT)** : version simple — commandes à encaisser,
choix du moyen de paiement (espèces, D-Money, Waafi), marquage « payé », mise à jour en temps réel.

**Employés (dans `/admin`)** : nouvel onglet listant les employés du restaurant, création directe
d'un employé (nom, e-mail, mot de passe, rôle), changement de rôle, activation/désactivation.
La création passe par une fonction serveur qui vérifie que le demandeur est bien administrateur
du restaurant concerné.

## 5. Pages existantes

- Carte client au QR : nouvelle adresse `/r/<restaurant>` (avec `?table=5`), qui charge le menu,
  le nom et le logo du restaurant. L'ancienne page d'accueil devient une page de présentation
  avec accès à la connexion.
- `/carte` (menu imprimable) devient `/r/<restaurant>/carte`.
- `/admin`, `/serveur`, `/cuisine` : mêmes fonctionnalités, mais les données sont filtrées sur le
  restaurant de l'utilisateur connecté, y compris le temps réel, le cache hors ligne et la file
  d'attente locale.

## Détails techniques

- Migration SQL unique : tables `restaurants` + `profiles` (enum `app_role`), colonnes
  `restaurant_id` sur `categories`, `plats`, `commandes`, `lignes_commande`, `paiements`,
  backfill vers le restaurant par défaut, `NOT NULL`, index, GRANTs, RLS et politiques par table,
  fonctions `SECURITY DEFINER` `is_super_admin`, `get_auth_restaurant_id`, `has_role`.
- Authentification e-mail/mot de passe activée côté Cloud ; création d'employés via
  `createServerFn` avec vérification du rôle appelant avant l'appel Admin API.
- Routage : sous-arbre `_authenticated` avec redirection par rôle ; routes publiques
  `/`, `/auth`, `/reset-password`, `/r/$slug`, `/r/$slug/carte`.
- Le suivi client des commandes reste basé sur les identifiants stockés localement, avec une
  politique de lecture restreinte à ces commandes.

## Note

Le changement de règles d'accès et d'adresses QR est important : les QR déjà imprimés pointant
vers `/` devront être régénérés vers `/r/chez-ber-lula`. Publication recommandée après la mise
en place.
