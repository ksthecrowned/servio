# Servio Staff — Spec app native

> App React Native (Expo) pour tout le personnel : serveurs, cuisine, caisse.
> Remplace les pages web `/staff/*` comme canal principal sur téléphone.
> Dernière mise à jour : 2026-11-30

---

## Table des matières

1. [Vision et périmètre](#1-vision-et-périmètre)
2. [Stack technique](#2-stack-technique)
3. [Structure du projet](#3-structure-du-projet)
4. [Authentification PIN](#4-authentification-pin)
5. [Notifications push — Firebase](#5-notifications-push--firebase)
6. [Vue Serveur](#6-vue-serveur)
7. [Vue Cuisine](#7-vue-cuisine)
8. [Vue Caisse](#8-vue-caisse)
9. [Briefing de service](#9-briefing-de-service)
10. [Changements backend](#10-changements-backend)
11. [Partage de code avec le web](#11-partage-de-code-avec-le-web)
12. [Déploiement](#12-déploiement)
13. [Ordre d'implémentation](#13-ordre-dimplémentation)

---

## 1. Vision et périmètre

### Ce que l'app fait
- Authentification par rôle + PIN (même logique que le web)
- Vue métier adaptée au rôle (serveur / cuisine / caisse)
- Réception de notifications push + vibration haptique même téléphone verrouillé
- Passage de commande pour une table (serveur uniquement)
- Réception et lecture des briefings de service

### Ce que l'app ne fait pas (hors scope V1)
- Gestion du dashboard owner (reste sur web)
- Paiement (rôle caisse uniquement dans l'app — confirmation manuelle)
- Création de staff ou de tables
- Analytics

### Relation avec les pages web staff
Les routes `/staff/kitchen`, `/staff/waiter`, `/staff/cashier` sont **conservées** pour les écrans muraux fixes (tablette cuisine, écran caisse). L'app native est le canal principal sur téléphone personnel.

---

## 2. Stack technique

| Outil | Rôle | Version cible |
|---|---|---|
| **Expo SDK** | Framework React Native, managed workflow | 53+ |
| **Expo Router** | Navigation fichier (comme Next.js App Router) | v4 |
| **TypeScript** | Typage statique, partagé avec le web | 5 |
| **Supabase JS** | Client DB, compatible React Native | ^2.112 |
| **expo-notifications** | Réception push FCM + APNs, permissions | latest |
| **expo-haptics** | Vibration haptique native | latest |
| **expo-secure-store** | Stockage session staff (équivalent HttpOnly cookie) | latest |
| **expo-build-properties** | Config native build | latest |
| **Firebase** | FCM pour push Android + relais APNs pour iOS | — |
| **EAS Build** | Compilation APK / IPA en CI | — |
| **EAS Update** | Mises à jour OTA sans App Store | — |

### Pas de Redux / Zustand
État local avec `useState` + `useContext`. L'app est simple : une vue par rôle, pas de navigation complexe.

---

## 3. Structure du projet

Repo séparé : `servio-staff/` (ou monorepo avec `packages/shared` pour les types Supabase).

```
servio-staff/
├── app/
│   ├── _layout.tsx               # Root layout : session guard, notifications setup
│   ├── index.tsx                 # Login : sélection rôle + PIN
│   ├── (waiter)/
│   │   ├── _layout.tsx           # Layout serveur (header + badge briefing)
│   │   ├── index.tsx             # Home serveur : plan de salle + demandes
│   │   ├── table/[id].tsx        # Détail table
│   │   └── order/index.tsx       # Passer commande pour une table
│   ├── (kitchen)/
│   │   ├── _layout.tsx
│   │   └── index.tsx             # Home cuisine : file commandes
│   └── (cashier)/
│       ├── _layout.tsx
│       └── index.tsx             # Home caisse : additions ouvertes
│
├── components/
│   ├── ui/                       # Boutons, badges, cards génériques
│   ├── order-card.tsx            # Carte commande (cuisine + serveur)
│   ├── table-card.tsx            # Carte table (serveur)
│   ├── bill-card.tsx             # Carte addition (caisse)
│   ├── briefing-banner.tsx       # Bandeau briefing non lu
│   ├── pin-input.tsx             # Saisie PIN à 4 chiffres
│   └── role-selector.tsx         # Sélection du rôle au login
│
├── lib/
│   ├── supabase.ts               # Client Supabase (AsyncStorage adapter)
│   ├── session.ts                # Lecture / écriture session dans SecureStore
│   ├── notifications.ts          # Setup FCM, enregistrement token, handlers
│   ├── haptics.ts                # Wrappers vibration par type d'événement
│   └── api/
│       ├── orders.ts             # Fetch + mutations commandes
│       ├── tables.ts             # Fetch tables + statuts
│       ├── requests.ts           # Fetch demandes serveur
│       ├── bills.ts              # Fetch additions
│       └── staff.ts              # place_order pour serveur, mark_bill_paid
│
├── types/
│   └── database.types.ts         # Copie ou lien symlink depuis servio/src/lib/supabase/
│
├── constants/
│   ├── vibration.ts              # Patterns haptics par événement
│   └── polling.ts                # Intervalles de refresh
│
├── app.json                      # Config Expo
├── eas.json                      # Config EAS Build + Update
└── package.json
```

---

## 4. Authentification PIN

### Flow

```
Ouvrir l'app
  │
  ├── Session valide dans SecureStore ?
  │     └── Oui → rediriger vers vue du rôle
  │
  └── Non → écran Login
            ├── Sélectionner le rôle (Serveur / Cuisine / Caisse)
            └── Saisir PIN à 4 chiffres
                  ├── Succès → stocker session, enregistrer token FCM, rediriger
                  └── Échec → afficher erreur + compteur tentatives
```

### Écran login

```
┌─────────────────────────────────────────┐
│                                         │
│           [Logo Servio]                 │
│                                         │
│  Sélectionnez votre rôle                │
│                                         │
│  ┌──────────┐ ┌──────────┐ ┌─────────┐ │
│  │ 🍽 Salle │ │ 👨‍🍳 Cuisine│ │ 💳 Caisse│ │
│  └──────────┘ └──────────┘ └─────────┘ │
│                                         │
│  Code PIN                               │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐           │
│  │ ●  │ │ ●  │ │    │ │    │           │
│  └────┘ └────┘ └────┘ └────┘           │
│                                         │
│  [Pavé numérique 3×4]                   │
│                                         │
│  Tentatives restantes : 3               │  ← affiché après 2 échecs
└─────────────────────────────────────────┘
```

### Validation

- Appel à l'action `staff-auth` existante via l'API Next.js (même endpoint que le web)
- Alternative : reproduire la logique PIN côté React Native en appelant directement Supabase avec service-role (à trancher selon sécurité souhaitée)
- Throttling identique au web (géré côté serveur)

### Session

```typescript
// lib/session.ts
interface StaffSession {
  staffId: string
  restaurantId: string
  branchId: string
  role: 'waiter' | 'kitchen' | 'cashier'
  expiresAt: number  // timestamp Unix
}

// Stocké dans expo-secure-store sous la clé "staff_session"
```

- Durée : 12 heures (identique au web)
- À chaque démarrage : vérifier `expiresAt` + re-fetch le staff row pour valider `is_active`
- Si staff désactivé : détruire la session, rediriger vers login

### Déconnexion

- Bouton en haut à droite de chaque vue (icône `LogOut`)
- Efface la session de SecureStore
- Ne révoque pas le token FCM immédiatement (il sera ignoré côté Edge Function si staff inactif)

---

## 5. Notifications push — Firebase

### Setup Firebase

1. Créer un projet Firebase (`servio-staff`)
2. Ajouter une app Android (package : `com.servio.staff`) → télécharger `google-services.json`
3. Ajouter une app iOS (bundle ID : `com.servio.staff`) → télécharger `GoogleService-Info.plist`
4. Configurer APNs dans Firebase (clé p8 Apple Developer)
5. Placer les fichiers dans `servio-staff/` (gitignore les credentials)

### Configuration Expo

```json
// app.json
{
  "expo": {
    "plugins": [
      ["expo-notifications", {
        "icon": "./assets/notification-icon.png",
        "color": "#1a1a2e",
        "sounds": ["./assets/sounds/kitchen.wav", "./assets/sounds/waiter.wav", "./assets/sounds/cashier.wav"]
      }],
      "@react-native-firebase/app",
      "@react-native-firebase/messaging"
    ],
    "android": {
      "googleServicesFile": "./google-services.json",
      "package": "com.servio.staff"
    },
    "ios": {
      "googleServicesFile": "./GoogleService-Info.plist",
      "bundleIdentifier": "com.servio.staff"
    }
  }
}
```

### Enregistrement du token

Au login réussi, immédiatement après création de session :

```typescript
// lib/notifications.ts
async function registerDeviceToken(staffId: string) {
  const { status } = await Notifications.requestPermissionsAsync()
  if (status !== 'granted') return

  const token = (await Notifications.getDevicePushTokenAsync()).data
  const platform = Platform.OS  // 'android' | 'ios'

  await supabase
    .from('staff_devices')
    .upsert({
      staff_id: staffId,
      fcm_token: token,
      platform,
      updated_at: new Date().toISOString()
    }, { onConflict: 'staff_id,platform' })
}
```

### Patterns de vibration

```typescript
// constants/vibration.ts
export const HAPTICS = {
  newOrder:    () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),  // 3 impulsions
  orderReady:  () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),  // 2 impulsions
  waiterCall:  () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),              // 2 impulsions
  billRequest: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),               // 1 impulsion
  briefing:    () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),               // 1 impulsion
}
```

### Réception des notifications

```typescript
// app/_layout.tsx
useEffect(() => {
  // App en foreground
  const sub = Notifications.addNotificationReceivedListener(notif => {
    const { type } = notif.request.content.data
    HAPTICS[type]?.()
    // Refresh les données concernées
    invalidateQuery(type)
  })

  // Tap sur notification (background / killed)
  const subResponse = Notifications.addNotificationResponseReceivedListener(response => {
    const { type, tableId } = response.notification.request.content.data
    router.push(routeForType(type, tableId))
  })

  return () => { sub.remove(); subResponse.remove() }
}, [])
```

### Payload notification type

```json
{
  "title": "Nouvelle commande — Table 5",
  "body": "3 plats · 18 500 XAF",
  "data": {
    "type": "newOrder",
    "orderId": "uuid",
    "tableId": "uuid",
    "restaurantId": "uuid"
  }
}
```

| `type` | Destinataire | Titre | Corps |
|---|---|---|---|
| `newOrder` | Cuisine | "Nouvelle commande — Table [n]" | "[x] plats · [montant] XAF" |
| `orderReady` | Serveur de la table | "Commande prête — Table [n]" | "Les plats sont prêts à être servis" |
| `waiterCall` | Serveur de la table | "Appel serveur — Table [n]" | "Un client vous appelle" |
| `billRequest` | Caisse | "Addition demandée — Table [n]" | "Montant estimé : [x] XAF" |
| `tableScan` | Serveur de la table | "Table [n] occupée" | "Un client vient de scanner le QR" |
| `briefing` | Tout le staff actif | "Nouveau briefing" | Contenu tronqué à 80 chars |

---

## 6. Vue Serveur

### Home

```
┌─────────────────────────────────────────┐
│  Servio Staff          [Briefing 🔴1]   │  ← Header
│  Jean-Pierre · Serveur        [Logout]  │
├─────────────────────────────────────────┤
│  ◉ Mes demandes                3        │  ← Onglets
│  ○ Mes tables                          │
├─────────────────────────────────────────┤
│  URGENT · il y a 4 min                  │  ← Escalade > 3 min
│  Table 3 — Appel serveur                │
│                                         │
│  Table 7 — Addition demandée            │
│  il y a 1 min                           │
│                                         │
│  ── À servir ──                         │
│  Table 2 · Commande #124                │
│  Poulet braisé × 2, Tilapia × 1         │
│  [Marquer servi]                        │
└─────────────────────────────────────────┘
```

**Onglet "Mes demandes"**
- Demandes de la session active triées par ancienneté
- Badge rouge sur demandes > 3 min (escalade)
- Pull-to-refresh + polling 10s
- Tap → modal de confirmation pour résoudre

**Onglet "Mes tables"**
- Liste des tables du branch assignées à ce serveur en premier
- Tables des collègues en second (grisées)
- Statut visuel par couleur :

| Statut | Couleur | Libellé |
|---|---|---|
| Libre | Vert clair | Libre |
| Scannée (< 5 min, pas encore commandé) | Bleu | Scannée |
| En attente de commande (> 5 min) | Orange | En attente |
| Commandes actives | Bleu foncé | En cours |
| Prête à débarrasser | Violet | À débarrasser |

- Tap sur une table → écran détail table

### Détail table

```
┌─────────────────────────────────────────┐
│  ← Table 7                              │
│  Scannée il y a 8 min · 2 couverts      │
├─────────────────────────────────────────┤
│  [Passer une commande]                  │  ← CTA principal
│  [Table débarrassée]                    │  ← si statut = à débarrasser
│  [Table accueillie]                     │  ← si statut = scannée
├─────────────────────────────────────────┤
│  COMMANDES ACTIVES                      │
│                                         │
│  Commande #124 · 12:34                  │
│  ● En préparation                       │
│  Poulet braisé (Normale) × 2            │
│  Tilapia grillé × 1                     │
│  Total : 43 000 XAF                     │
│                                         │
│  Commande #126 · 12:51                  │
│  ○ En attente                           │
│  Jus de gingembre × 3                  │
│  Total : 6 000 XAF                      │
└─────────────────────────────────────────┘
```

### Passer une commande pour une table

Flow : Détail table → [Passer une commande] → Menu → Panier → Envoi

```
Écran Menu (lecture seule, identique au menu client)
├── Catégories + plats
├── Tap plat → bottom sheet (variantes, addons, qté, instructions)
├── Ajout au panier interne (non partagé avec le localStorage client)
└── Bouton panier flottant → écran panier

Écran Panier serveur
├── Lignes avec modif quantité + suppression
├── Code promo optionnel
├── Nom client optionnel
└── [Commander pour la Table 7]
      └── Appel place_order(restaurantId, branchId, tableId, items, coupon, staffId)
            └── Succès → retour détail table, toast "Commande envoyée"
```

Le menu servi ici est les mêmes données que le QR client. Pas de duplication : même requête Supabase.

---

## 7. Vue Cuisine

### Home

```
┌─────────────────────────────────────────┐
│  Servio Staff             [Briefing]    │
│  Cuisine · Branche Centre    [Logout]   │
├─────────────────────────────────────────┤
│  EN ATTENTE              2              │
│  ──────────────────────────────────     │
│  ┌─────────────────────────────────┐   │
│  │ Table 5 · il y a 3 min  #123   │   │
│  │ Poulet braisé (Normale) × 2    │   │
│  │ Tilapia × 1 — « sans piment »  │   │
│  │ Total : 43 000 XAF             │   │
│  │ [Accepter]                     │   │
│  └─────────────────────────────────┘   │
│                                         │
│  EN PRÉPARATION          1              │
│  ──────────────────────────────────     │
│  ┌─────────────────────────────────┐   │
│  │ Table 2 · il y a 7 min  #121   │   │
│  │ Jus de fruits × 3              │   │
│  │ [Marquer prêt]                 │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

### Order card — états et actions

| Statut | Action disponible | Résultat |
|---|---|---|
| `pending` | [Accepter] | → `accepted` |
| `accepted` | [Démarrer] | → `preparing` |
| `preparing` | [Marquer prêt] | → `ready`, notifie serveur |
| `ready` | — | Disparaît après 60s ou confirmation serveur |

- Tap long sur order card → [Annuler avec motif] (input texte obligatoire)
- Pull-to-refresh + polling 8s
- Nouvelle commande : haptic `newOrder` + son `kitchen.wav`

### Gestion disponibilité

- Bouton "Gérer la carte" en haut à droite du header
- Modal liste tous les plats actifs du branch
- Toggle par plat : Disponible ↔ Épuisé
- Changement immédiat en DB → propagé aux menus clients ouverts au prochain poll (5s)

---

## 8. Vue Caisse

### Home

```
┌─────────────────────────────────────────┐
│  Servio Staff             [Briefing]    │
│  Caisse · Branche Centre     [Logout]   │
├─────────────────────────────────────────┤
│  ADDITIONS OUVERTES          3          │
│  ──────────────────────────────────     │
│  ┌─────────────────────────────────┐   │
│  │ Table 7 · demandée il y a 2 min │   │
│  │ 4 commandes · 87 500 XAF        │   │
│  │ [Voir le détail]                │   │
│  └─────────────────────────────────┘   │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │ Table 3 · demandée il y a 8 min │   │
│  │ 2 commandes · 32 000 XAF        │   │
│  │ [Voir le détail]                │   │
│  └─────────────────────────────────┘   │
│                                         │
│  ── Réglées aujourd'hui ──              │
│  Table 1 · 12:14 · 54 000 XAF · Cash   │
│  Table 4 · 12:38 · 23 500 XAF · MoMo   │
└─────────────────────────────────────────┘
```

### Détail addition

```
┌─────────────────────────────────────────┐
│  ← Addition · Table 7                  │
├─────────────────────────────────────────┤
│  COMMANDES                              │
│  #123 · Poulet braisé × 2   43 000 XAF │
│  #126 · Jus gingembre × 3    6 000 XAF │
│  #128 · Dessert × 1         12 000 XAF │
├─────────────────────────────────────────┤
│  Sous-total                 61 000 XAF  │
│  Réduction (CODE10)         −6 100 XAF  │
│  ─────────────────────────────────────  │
│  Total                      54 900 XAF  │
├─────────────────────────────────────────┤
│  Moyen de paiement                      │
│  ● Espèces                              │
│  ○ Mobile Money                         │
│                                         │
│  [Encaisser · 54 900 XAF]               │
└─────────────────────────────────────────┘
```

- [Encaisser] appelle `mark_bill_paid(billId, paymentMethod)`
- Confirmation : haptic `billRequest` + toast "Paiement enregistré · Table débarrassée"
- Retour automatique à la liste des additions
- Pull-to-refresh + polling 10s
- Nouvelle addition : haptic `billRequest` + son `cashier.wav`

---

## 9. Briefing de service

Visible par tous les rôles.

### Bandeau

Si un briefing non lu existe : bandeau orange en haut du home de chaque rôle.

```
┌─────────────────────────────────────────┐
│  📢 Nouveau briefing — tap pour lire    │
└─────────────────────────────────────────┘
```

### Modal briefing

```
┌─────────────────────────────────────────┐
│  Briefing · il y a 5 min                │
│  ─────────────────────────────────────  │
│  Plus de poulet braisé ce soir. Le      │
│  plat du jour est le Ndolé spécial.     │
│  La clim salle 2 est en panne.          │
│                                         │
│  — Marie (Manager)                      │
│                                         │
│  [Compris]                              │
└─────────────────────────────────────────┘
```

- "Compris" marque le briefing comme lu pour ce device (local uniquement, pas en DB en V1)
- Briefings listés du plus récent au plus ancien, filtrés sur les 24 dernières heures

---

## 10. Changements backend

### Migration DB

#### `staff_devices` — adapter pour FCM

La colonne actuelle `push_subscription jsonb` est conçue pour le Web Push. L'app native utilise des tokens FCM (strings).

```sql
-- Migration : 20261201000001_staff_devices_fcm
ALTER TABLE staff_devices
  ADD COLUMN platform  text CHECK (platform IN ('web', 'android', 'ios')),
  ADD COLUMN fcm_token text,
  ADD COLUMN updated_at timestamptz DEFAULT now();

-- Contrainte : fcm_token requis pour native, push_subscription pour web
ALTER TABLE staff_devices
  ADD CONSTRAINT staff_devices_token_check CHECK (
    (platform = 'web' AND push_subscription IS NOT NULL) OR
    (platform IN ('android', 'ios') AND fcm_token IS NOT NULL)
  );

-- Index pour lookup par token
CREATE UNIQUE INDEX staff_devices_fcm_token_idx ON staff_devices (staff_id, platform);
```

#### `orders` — attribution commande serveur

```sql
-- Migration : 20261201000002_order_placed_by_staff
ALTER TABLE orders
  ADD COLUMN placed_by_staff_id uuid REFERENCES staff(id) ON DELETE SET NULL;
```

### Supabase Edge Function — `notify-staff`

Déclenchée par Database Webhook sur :
- INSERT sur `orders` → notifie la cuisine
- UPDATE sur `orders` (status = 'ready') → notifie le serveur
- INSERT sur `waiter_requests` (type = 'call_waiter' | 'water' | 'other') → notifie le serveur
- INSERT sur `waiter_requests` (type = 'bill') → notifie la caisse
- INSERT sur `table_sessions` → notifie le serveur
- INSERT sur `service_briefings` → notifie tout le staff actif du branch

```typescript
// supabase/functions/notify-staff/index.ts
import { createClient } from '@supabase/supabase-js'

Deno.serve(async (req) => {
  const payload = await req.json()
  const { table, record, type } = payload

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  // 1. Résoudre les destinataires selon l'événement
  const recipients = await resolveRecipients(supabase, table, record, type)

  // 2. Récupérer les tokens FCM
  const { data: devices } = await supabase
    .from('staff_devices')
    .select('fcm_token, platform')
    .in('staff_id', recipients.staffIds)
    .not('fcm_token', 'is', null)

  if (!devices?.length) return new Response('no devices', { status: 200 })

  // 3. Envoyer via FCM
  const notification = buildNotification(table, record, type)

  await fetch('https://fcm.googleapis.com/v1/projects/servio-staff/messages:send', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${await getFCMToken()}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: {
        token: devices[0].fcm_token,  // un appel par token en prod (batch possible)
        notification: { title: notification.title, body: notification.body },
        data: notification.data,
        android: { priority: 'high' },
        apns: { payload: { aps: { sound: notification.sound } } }
      }
    })
  })

  return new Response('ok', { status: 200 })
})
```

### Variables d'environnement à ajouter

```bash
# Supabase Edge Function secrets
FIREBASE_PROJECT_ID=servio-staff
FIREBASE_SERVICE_ACCOUNT_KEY=<json>   # compte de service Firebase
```

---

## 11. Partage de code avec le web

### Types Supabase

`database.types.ts` est généré depuis les migrations. Deux approches :

**Option A — copie simple (recommandée pour démarrer)**
```
servio/src/lib/supabase/database.types.ts  →  copie dans  →  servio-staff/types/database.types.ts
```
Script de copie dans le Makefile ou `package.json` du monorepo.

**Option B — monorepo avec package partagé**
```
packages/db-types/
  └── index.ts   # export unique du fichier généré
servio/ et servio-staff/ → importent @servio/db-types
```
Plus propre mais overhead de configuration turborepo/nx.

### Logique métier

Pas de partage de logique métier en V1. Les Server Actions Next.js restent côté web. L'app native appelle directement Supabase ou des endpoints Next.js dédiés selon le cas.

---

## 12. Déploiement

### Développement

```bash
# Lancer l'app sur Expo Go (Android/iOS)
npx expo start

# Ou sur simulateur
npx expo run:android
npx expo run:ios
```

> Les push notifications ne fonctionnent **pas** sur Expo Go.
> Pour tester les push, utiliser un build de développement EAS.

### Build de développement (push + native modules)

```bash
# Installer EAS CLI
npm i -g eas-cli

# Login
eas login

# Configurer
eas build:configure

# Build dev (Android)
eas build --profile development --platform android
```

### Production

```bash
# APK Android
eas build --profile production --platform android

# IPA iOS
eas build --profile production --platform ios
```

### Mises à jour OTA (sans App Store)

```bash
# Pousser une mise à jour JS/assets sans rebuild natif
eas update --branch production --message "Fix waiter board"
```

Les mises à jour OTA fonctionnent pour tout changement n'impliquant pas de code natif (la grande majorité des changements UI et logique).

### `eas.json`

```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "production": {
      "android": { "buildType": "apk" },
      "ios": { "simulator": false }
    }
  },
  "submit": {
    "production": {}
  }
}
```

---

## 13. Ordre d'implémentation

Chaque étape est testable et livrable indépendamment.

### Étape 1 — Projet Expo + login PIN
- Init projet Expo avec Expo Router
- Écran sélection rôle + saisie PIN
- Validation contre l'API (action `staff-auth`)
- Session dans SecureStore
- Guard de session au démarrage

**Livrable :** l'app s'ouvre, on peut se connecter avec un PIN valide, la session persiste.

### Étape 2 — Migration DB + setup Firebase
- Migration `staff_devices` (ajout `fcm_token`, `platform`)
- Créer le projet Firebase
- Configurer `expo-notifications` + `@react-native-firebase/messaging`
- Enregistrement du token FCM au login
- Vérification : token visible dans `staff_devices`

**Livrable :** token FCM enregistré en DB après login.

### Étape 3 — Edge Function `notify-staff`
- Écrire et déployer l'Edge Function
- Créer les Database Webhooks pour chaque événement
- Tester : insérer une commande en DB → notification reçue sur le téléphone

**Livrable :** push notification de bout en bout.

### Étape 4 — Vue Cuisine
- Liste des commandes par statut
- Actions accept / prepare / ready
- Gestion disponibilité plats
- Haptics + son à l'arrivée d'une nouvelle commande

**Livrable :** un cuisinier peut gérer toutes ses commandes depuis son téléphone.

### Étape 5 — Vue Serveur (sans passer commande)
- Plan de salle avec statuts
- Demandes actives + escalade
- À servir
- Marquer servi, table débarrassée, table accueillie

**Livrable :** un serveur voit et gère ses tables et demandes.

### Étape 6 — Passer commande pour une table
- Vue menu (fetch données restaurant)
- Bottom sheet détail plat
- Panier interne serveur
- Appel `place_order` avec `placed_by_staff_id`
- Migration `placed_by_staff_id` sur `orders`

**Livrable :** un serveur peut saisir une commande au nom d'une table.

### Étape 7 — Vue Caisse
- Liste additions ouvertes
- Détail addition
- Encaisser (espèces / Mobile Money)
- Haptics + son à l'arrivée d'une demande d'addition

**Livrable :** la caisse peut traiter tous les paiements depuis son téléphone.

### Étape 8 — Briefing de service
- Fetch briefings du branch (24h)
- Bandeau "non lu"
- Modal lecture
- Notification push à l'envoi d'un briefing

**Livrable :** le manager envoie un briefing, tout le staff est notifié.

### Étape 9 — Polish
- Gestion des erreurs réseau (retry, message offline)
- Empty states soignés
- Transitions et animations
- Tests sur appareils réels (Android bas de gamme, réseau 3G)
