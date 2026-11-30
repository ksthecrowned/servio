# Servio — Spécifications fonctionnelles

> Fonctionnalités définies en session de conception. Complètent le PRD.md existant.
> Dernière mise à jour : 2026-11-30

---

## Table des matières

1. [App native staff](#1-app-native-staff)
2. [Double mode de commande](#2-double-mode-de-commande)
3. [Feedback et sondage post-paiement](#3-feedback-et-sondage-post-paiement)
4. [Allergènes et composition des plats](#4-allergènes-et-composition-des-plats)
5. [Alerte "table scannée"](#5-alerte-table-scannée)
6. [Réservations](#6-réservations)
7. [Plats du jour](#7-plats-du-jour)
8. [Briefing de service](#8-briefing-de-service)

---

## 1. App native staff

### Vision
Remplacer les pages web staff (`/staff/kitchen`, `/staff/waiter`, `/staff/cashier`) comme canal principal pour tout le personnel en salle et en cuisine. Chaque membre du staff utilise son téléphone personnel. Les pages web restent disponibles pour les écrans muraux fixes (iPad cuisine, écran caisse).

### Stack
- **Expo** (React Native + TypeScript)
- **Firebase Cloud Messaging** (push Android + iOS)
- **expo-notifications** — réception des push
- **expo-haptics** — retour haptique natif
- **Supabase JS** — même client que le web, compatible React Native

### Authentification
- Sélection du rôle (Serveur / Cuisine / Caisse)
- Saisie du PIN à 4 chiffres
- Validation côté serveur via l'action `staff-auth` existante
- Session stockée en SecureStore (équivalent HttpOnly cookie)
- Même throttling que le web : 5 échecs / 15 min par device, 20 / heure par rôle

### Enregistrement device
- Au premier login, l'app demande la permission de notifications
- Le token FCM est enregistré dans `staff_devices` avec `staff_id`, `device_token`, `platform`
- À chaque login, le token est rafraîchi si expiré

### Vues par rôle

#### Serveur
```
Home
├── Plan de salle (liste des tables avec statut visuel)
│     libre | scannée | en attente de commande | commandes en cours | prête à débarrasser
├── Demandes actives
│     appels serveur + demandes d'addition, triés par ancienneté
├── À servir
│     plats marqués "prêt" par la cuisine
└── Détail table
      ├── Commandes en cours (statut par plat)
      ├── [Passer une commande] → menu → panier → envoi cuisine
      └── [Table débarrassée]
```

#### Cuisine
```
Home
├── File de commandes
│     pending → accepted → preparing → ready
│     triées par heure de passage, groupées par table
├── Détail commande
│     liste des plats, variantes, instructions, addons
│     [Accepter] [En préparation] [Prêt]
└── Gestion disponibilité
      liste des plats actifs → [Marquer épuisé] → propagation immédiate
```

#### Caisse
```
Home
├── Additions ouvertes
│     table, nombre de plats, montant total, heure de demande
├── Détail addition
│     liste des plats commandés, total, coupon appliqué
│     [Encaisser en espèces] [Encaisser Mobile Money]
└── Historique du service (paiements confirmés aujourd'hui)
```

### Notifications push + vibrations

| Événement | Destinataire | Vibration |
|---|---|---|
| Nouveau scan QR (table occupée) | Serveur de la table | 1 buzz court |
| Nouvelle commande | Tous les cuisiniers actifs | 3 buzz longs |
| Plat prêt | Serveur de la table | 2 buzz |
| Appel serveur | Serveur de la table | 2 buzz |
| Demande d'addition | Caisse | 1 buzz |
| Briefing de service | Tout le staff actif | 1 buzz court |
| Note ≤ 2 soumise (feedback) | Propriétaire (dashboard) | — |

### Infrastructure push

```
Supabase DB (INSERT / UPDATE)
  └── Database Webhook
        └── Supabase Edge Function `notify-staff`
              ├── Résout le(s) destinataire(s) selon l'événement
              ├── Récupère le(s) token(s) FCM dans staff_devices
              └── POST Firebase Cloud Messaging API
```

### Pages web staff — évolution
Conservées sans modification. Polling 5–30s suffisant pour un écran fixe surveillé en permanence. Elles ne reçoivent pas de push.

---

## 2. Double mode de commande

### Vision
Un client peut passer sa commande lui-même via le QR (mode autonome), ou demander à ce que le serveur la saisisse pour lui (mode assisté). Les deux coexistent sans toggle, pour le même restaurant, pour la même table. Aucun conflit possible — ce sont deux commandes indépendantes sur la même session de table.

### Mode autonome (existant)
Client → menu → panier → `place_order()` → cuisine.
Pas de changement.

### Mode assisté (à ajouter)
Le client signale verbalement ou via le bouton "Appeler le serveur" qu'il veut commander avec assistance. Le serveur ouvre la table dans son app, construit le panier et passe la commande au nom de la table.

### Attribution
```sql
ALTER TABLE orders
  ADD COLUMN placed_by_staff_id uuid REFERENCES staff(id) ON DELETE SET NULL;
-- NULL = commande autonome, renseigné = commande assistée
```

La valeur est renseignée par l'app native quand le serveur place la commande.

### Flux waiter app — "Passer une commande"
1. Serveur ouvre le détail d'une table
2. Tape "Passer une commande"
3. Voit le menu complet (mêmes données que le QR client)
4. Construit le panier (plats, variantes, addons, quantité)
5. Optionnel : saisit un code promo
6. Confirme → `place_order(restaurantId, branchId, tableId, items, coupon, staffId)`
7. La commande apparaît dans la file cuisine et dans l'onglet "Suivi" du client

### Analytics
Le dashboard owner affiche la répartition :
- % commandes autonomes vs assistées
- Par tranche horaire, par jour

---

## 3. Feedback et sondage post-paiement

### Vision
Recueillir l'avis du client au moment optimal : juste après la confirmation du paiement, avant qu'il quitte sa table. Le feedback est facultatif, rapide (< 1 minute), lié au serveur qui a géré la table.

### Déclencheur
- `mark_bill_paid()` s'exécute
- La page de suivi du client (qui poll) détecte le statut `paid`
- Redirection automatique vers `/menu/[restaurant]/[branch]/feedback/[sessionId]`
- Si le client a rangé son téléphone : le feedback est perdu, ce n'est pas bloquant

### Structure du sondage

| Dimension | Type | Obligatoire |
|---|---|---|
| Nourriture | Étoiles 1–5 | Non |
| Service (rapidité, amabilité) | Étoiles 1–5 | Non |
| Cadre (ambiance, propreté) | Étoiles 1–5 | Non |
| Rapport qualité-prix | Étoiles 1–5 | Non |
| Recommanderiez-vous ce restaurant ? | Oui / Non | Non |
| Qu'est-ce qui pourrait être amélioré ? | Texte libre | Non |

Toutes les dimensions sont optionnelles. Un bouton "Passer" permet de sauter entièrement.

### Schéma DB
```sql
ALTER TABLE feedback
  ADD COLUMN ambiance          smallint CHECK (ambiance BETWEEN 1 AND 5),
  ADD COLUMN value_for_money   smallint CHECK (value_for_money BETWEEN 1 AND 5),
  ADD COLUMN would_recommend   boolean,
  ADD COLUMN improvement_text  text,
  ADD COLUMN served_by_staff_id uuid REFERENCES staff(id) ON DELETE SET NULL;
-- served_by_staff_id = serveur assigné à la table au moment du paiement
```

### Alerte propriétaire
- Si au moins une dimension ≤ 2 : notification push au propriétaire (dashboard web ou future app owner)
- Message : "Avis négatif — Table [X], [date], note service : [n]/5"

### Dashboard owner — onglet Analytics
- Score moyen par dimension, avec courbe sur 30 / 90 jours
- Taux de réponse (feedbacks reçus / tables servies)
- Tableau "Mes serveurs" : note de service moyenne par employé
- Liste des verbatims "Qu'est-ce qui pourrait être amélioré ?" par ordre chronologique inverse

---

## 4. Allergènes et composition des plats

### Vision
Permettre au client de savoir ce que contient un plat avant de le commander, pour éviter les réactions allergiques. Le propriétaire renseigne les allergènes et les ingrédients principaux depuis son dashboard.

### Les 14 allergènes majeurs (directive EU + usage courant)
Gluten · Crustacés · Œufs · Poisson · Arachides · Soja · Lait · Fruits à coque · Céleri · Moutarde · Graines de sésame · Anhydride sulfureux · Lupin · Mollusques

### Schéma DB
```sql
-- Allergènes disponibles (table de référence, seedée)
CREATE TABLE allergens (
  id   smallint PRIMARY KEY,
  name text NOT NULL,  -- ex: "Gluten", "Arachides"
  icon text            -- emoji ou code icône
);

-- Liaison plat ↔ allergènes
CREATE TABLE menu_item_allergens (
  menu_item_id uuid REFERENCES menu_items(id) ON DELETE CASCADE,
  allergen_id  smallint REFERENCES allergens(id),
  PRIMARY KEY (menu_item_id, allergen_id)
);

-- Ingrédients principaux (texte libre)
ALTER TABLE menu_items ADD COLUMN ingredients text;
```

### Dashboard — formulaire plat
- Champ texte "Ingrédients" (ex : "Poulet, oignons, tomates, piment, huile de palme")
- Sélecteur multi-choix des allergènes parmi les 14

### Menu client
- Fiche plat : section "Composition" avec les ingrédients + badges allergènes
- Icône d'avertissement sur la carte si le plat contient des allergènes

### Hors scope V1
- Filtrage du menu par allergène côté client (prévu V2)
- Profil allergènes mémorisé par client

---

## 5. Alerte "table scannée"

### Vision
Le serveur est notifié dès qu'un client scanne le QR de sa table, avant même qu'une commande soit passée. Il peut ainsi aller accueillir la table rapidement.

### Déclencheur
Quand la page `/menu/[restaurant]/[branch]/[table]` est chargée pour la première fois pour une session :
- Création (ou réutilisation) de la `table_session`
- Si la session vient d'être créée : événement `table_scanned` → notification au serveur de la table

### Escalade
- Si aucune commande n'est passée dans les **5 minutes** après le scan : notification de rappel au serveur
- Si toujours aucune commande après **10 minutes** : notification à tous les serveurs actifs du branch

### Schéma DB
```sql
ALTER TABLE table_sessions
  ADD COLUMN scanned_at timestamptz DEFAULT now(),
  ADD COLUMN greeted_at timestamptz;  -- renseigné quand le serveur marque "table accueillie"
```

### App waiter
- Bouton "Table accueillie" sur le détail d'une table en statut "scannée"
- Ce bouton renseigne `greeted_at` et arrête les rappels

### Hors scope V1
- Différencier "scan entrée" (QR de la salle) et "scan table" (QR de la table)

---

## 6. Réservations

### Vision
Permettre au restaurant de gérer les réservations entrantes et de les visualiser sur le plan de salle avant le service. Le serveur sait qu'une table est prise avant même que les clients arrivent.

### Périmètre V1
Gestion manuelle par le staff (pas de réservation en ligne par le client). Le propriétaire ou le serveur crée la réservation depuis le dashboard ou l'app.

### Schéma DB
```sql
CREATE TABLE reservations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id   uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  branch_id       uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  table_id        uuid REFERENCES restaurant_tables(id) ON DELETE SET NULL,
  guest_name      text NOT NULL,
  guest_phone     text,
  party_size      smallint NOT NULL CHECK (party_size > 0),
  scheduled_at    timestamptz NOT NULL,
  notes           text,
  status          text NOT NULL DEFAULT 'confirmed'
                    CHECK (status IN ('confirmed', 'seated', 'cancelled', 'no_show')),
  created_by      uuid REFERENCES staff(id) ON DELETE SET NULL,
  created_at      timestamptz DEFAULT now()
);
```

### Dashboard owner — nouvelle section `/dashboard/reservations`
- Liste des réservations du jour et du lendemain
- Formulaire de création : nom, téléphone, date/heure, nombre de personnes, table, notes
- Statuts : Confirmée / Installée / Annulée / No-show

### App waiter
- Onglet "Réservations" sur la vue home : réservations du service en cours et à venir
- Table "réservée" affichée distinctement dans la liste des tables (statut + heure + nom du client)
- Bouton "Installer" qui passe la réservation en `seated` et déclenche le flow normal (création session, table occupée)

### Plan de salle
- Tables avec réservation future affichées en couleur distincte
- Tooltip : "Réservée — Martin, 4 pers., 20h00"

### Hors scope V1
- Réservation en ligne par le client via un lien public
- Rappel SMS automatique au client
- Gestion des arrhes

---

## 7. Plats du jour

### Vision
Permettre au propriétaire ou au cuisinier d'ajouter rapidement des plats spéciaux pour le service en cours, sans modifier le menu permanent. Ces plats apparaissent en tête du menu client avec une mention visuelle distincte.

### Schéma DB
```sql
CREATE TABLE daily_specials (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  branch_id     uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  name          text NOT NULL,
  description   text,
  price         integer NOT NULL CHECK (price >= 0),  -- en XAF
  image_url     text,
  is_available  boolean NOT NULL DEFAULT true,
  valid_date    date NOT NULL DEFAULT current_date,
  created_by    uuid REFERENCES staff(id) ON DELETE SET NULL,
  created_at    timestamptz DEFAULT now()
);
```

### Dashboard owner — section `/dashboard/menu`
- Bouton "Ajouter un plat du jour" en haut de la page
- Formulaire allégé : nom, prix, description courte, photo (optionnelle)
- Liste des plats du jour actifs avec bouton "Retirer"
- Les plats du jour expirent automatiquement à minuit (`valid_date`)

### App native — cuisine
- Le cuisinier peut aussi ajouter / retirer un plat du jour directement depuis son app
- Utile en cours de service quand un ingrédient vient à manquer

### Menu client
- Section "Plats du jour" épinglée en haut du menu, avant les catégories
- Badge visuel distinct (ex : fond coloré, icône étoile)
- Comportement identique aux plats normaux : ajout panier, variantes si renseignées

### Hors scope V1
- Plats récurrents (ex : "tous les vendredis") — géré via le menu permanent
- Notification push client "nouveau plat du jour disponible"

---

## 8. Briefing de service

### Vision
Donner au manager un canal direct pour informer tout le staff actif avant ou pendant le service, sans passer par WhatsApp ou un appel. Les messages apparaissent dans l'app native de chaque membre du staff avec une notification push.

### Schéma DB
```sql
CREATE TABLE service_briefings (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
  branch_id     uuid NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
  content       text NOT NULL,
  sent_by       uuid REFERENCES profiles(id) ON DELETE SET NULL,
  sent_at       timestamptz DEFAULT now()
);
```

### Dashboard owner — envoi
- Champ texte + bouton "Envoyer au staff" dans le dashboard (section à définir : header, ou onglet dédié)
- Pas de limite de longueur stricte, mais prévu pour des messages courts (< 300 caractères)
- Historique des 10 derniers briefings visible par le propriétaire

### App native — réception
- Onglet ou section "Briefings" dans chaque vue staff
- À la réception : notification push + 1 buzz court
- Les briefings du jour sont listés chronologiquement
- Badge sur l'onglet si un briefing n'a pas encore été vu

### Visibilité
- Tous les membres du staff du branch concerné reçoivent le briefing
- Pas de ciblage par rôle en V1 (tout le monde voit tout)

### Hors scope V1
- Briefings ciblés par rôle (ex : message cuisine seulement)
- Accusés de lecture individuels
- Pièces jointes ou photos

---

## Récapitulatif des changements DB

| Migration | Contenu |
|---|---|
| `placed_by_staff_id` sur `orders` | Double mode de commande |
| Colonnes feedback étendues | Sondage post-paiement |
| `allergens` + `menu_item_allergens` + `ingredients` | Allergènes |
| `scanned_at` + `greeted_at` sur `table_sessions` | Alerte table scannée |
| Table `reservations` | Réservations |
| Table `daily_specials` | Plats du jour |
| Table `service_briefings` | Briefing de service |

## Récapitulatif des nouveaux écrans / routes

| Surface | Route / Écran |
|---|---|
| Web dashboard | `/dashboard/reservations` |
| Web menu client | `/menu/[restaurant]/[branch]/feedback/[sessionId]` |
| App native | Login PIN |
| App native | Home waiter + détail table + passer commande |
| App native | Home kitchen + gestion disponibilité |
| App native | Home cashier + détail addition |
| App native | Onglet réservations (waiter) |
| App native | Onglet briefings (tous rôles) |
