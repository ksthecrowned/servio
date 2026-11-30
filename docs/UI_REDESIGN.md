# Servio — Spec redesign UI client

> Refonte complète de l'expérience guest. Priorité : fluidité, immersion, simplicité.
> Dernière mise à jour : 2026-11-30

---

## Table des matières

1. [Principes directeurs](#1-principes-directeurs)
2. [Écran de scan](#2-écran-de-scan)
3. [Structure de navigation](#3-structure-de-navigation)
4. [Page menu](#4-page-menu)
5. [Bottom sheet — détail plat](#5-bottom-sheet--détail-plat)
6. [Panier](#6-panier)
7. [Confirmation de commande](#7-confirmation-de-commande)
8. [Suivi de commande](#8-suivi-de-commande)
9. [Demandes de service](#9-demandes-de-service)
10. [Animations et micro-interactions](#10-animations-et-micro-interactions)
11. [Typographie et couleurs](#11-typographie-et-couleurs)
12. [Fichiers impactés](#12-fichiers-impactés)
13. [Ordre d'implémentation](#13-ordre-dimplémentation)

---

## 1. Principes directeurs

**Food-first.** La nourriture est le produit. Les images sont grandes, le prix est lisible, l'ajout au panier est immédiat. Tout le reste est secondaire.

**Une seule action principale par écran.** Le client ne doit jamais se demander quoi faire. Chaque vue a un CTA évident.

**Natif dans le navigateur.** Transitions fluides, bottom sheets, spring animations — l'interface doit se sentir comme une app native, pas une page web qui se recharge.

**Invisible quand ça marche.** Les alertes, le tracking, les statuts — tout s'intègre au flux sans interrompre l'expérience.

---

## 2. Écran de scan

### Contexte
Affiché quand le client accède à `/menu/[restaurant]/[branch]` sans identifiant de table dans l'URL — c'est-à-dire sans avoir scanné le QR posé sur la table. Aucune navigation, aucune action alternative possible.

### Layout

```
┌─────────────────────────────────────────┐
│                                         │
│                                         │
│          [Logo / initiales]             │
│            Nom du restaurant            │
│                                         │
│                                         │
│      ╔═ ─ ─ ─ ─ ─ ─ ─ ─ ─ ═╗          │
│      ║                       ║          │
│      ║                       ║          │
│      ║                       ║          │
│      ║                       ║          │
│      ╚═ ─ ─ ─ ─ ─ ─ ─ ─ ─ ═╝          │
│                                         │
│       Scannez le QR de votre table      │
│   Le code QR se trouve sur votre table  │
│                                         │
│                                         │
└─────────────────────────────────────────┘
```

### Comportement du cadre
- Quatre coins animés qui "pulsent" lentement (scale 1 → 1.04 → 1, 2s loop)
- Une ligne de scan horizontale qui descend de haut en bas en boucle (opacity 0.6, 2.5s)
- Pas de vrai scanner caméra — le QR encode l'URL, c'est l'OS qui scanne

### Fond
- Couleur primaire du restaurant si disponible (chargée depuis le slug URL)
- Fallback : `oklch(0.14 0.02 260)` (quasi-noir bleuté)
- Texte et logo en blanc

### États
- **Chargement** (restaurant en cours de fetch) : spinner centré, fond sombre
- **Restaurant introuvable** : message d'erreur sobre, pas de cadre animé
- **Nominal** : cadre animé + texte

---

## 3. Structure de navigation

### Avant (supprimé)
Barre fixe 4 onglets en bas : Home · Menu · Service · Suivi

### Après

#### Header fixe (70px)
```
┌─────────────────────────────────────────┐
│  [Logo 36px]  Nom du restaurant         │
│  Table 7 · Session active        [🔔]   │
└─────────────────────────────────────────┘
```

- **Gauche** : logo circulaire (36px) + nom restaurant + numéro de table
- **Droite** : icône cloche `Bell` — badge numérique rouge si demande de service active ou commande en cours
- Fond : `backdrop-filter: blur(14px)`, semi-transparent
- Tap sur le logo : scroll en haut de page (pas de retour Home)

#### Pas de barre de navigation inférieure
Le menu est la vue principale et unique. Les autres fonctions sont accessibles contextuellement.

#### Cart bar flottant (apparaît dès qu'un article est ajouté)
```
┌─────────────────────────────────────────┐
│  🛒  3 articles          7 500 XAF  →   │
└─────────────────────────────────────────┘
```
- Position : fixe, bas de page, 16px de marge, coins arrondis 14px
- Fond : couleur primaire du restaurant
- Texte : blanc
- Hauteur : 56px
- Z-index au-dessus du contenu, en dessous des bottom sheets
- Animation d'apparition : spring de bas (translateY +60px → 0, 350ms)
- Disparaît quand le panier est vide

#### Accès au suivi de commande
- Depuis le cart bar : un onglet "Suivi" apparaît dans le bottom sheet panier si une commande est active
- Depuis le header : le badge sur la cloche signale une commande en cours ; tap → bottom sheet service avec onglet Suivi

---

## 4. Page menu

### Structure générale (scroll vertical)

```
┌─────────────────────────────────────────┐  ← Header fixe
│                                         │
│  [Cover image pleine largeur, 45vh]     │  ← Hero
│  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│  Nom du restaurant              [★ 4.7] │  ← Overlay bas
│  Cuisine française · Table 7            │
│                                         │
├─────────────────────────────────────────┤  ← Pills catégories (sticky)
│  [Tout] [Entrées] [Plats] [Desserts]  → │
├─────────────────────────────────────────┤
│                                         │
│  ✦ Sélection du moment                  │  ← Section featured (si items)
│  ──────────────────────────────────     │
│  [Card immersive] [Card] [Card] →       │  ← Scroll horizontal
│                                         │
├─────────────────────────────────────────┤
│                                         │
│  Entrées                     3 plats    │  ← Section catégorie
│  ──────────────────────────────────     │
│  [Dish card]                            │
│  [Dish card]                            │
│  [Dish card]                            │
│                                         │
│  Plats principaux           12 plats    │
│  ──────────────────────────────────     │
│  [Dish card]                            │
│  ...                                    │
└─────────────────────────────────────────┘
```

### Hero

- Image de couverture du restaurant : `object-fit: cover`, hauteur `45vh`, min `200px`
- Gradient overlay : transparent → `rgba(0,0,0,0.65)` sur les 50% inférieurs
- Overlay bas : nom du restaurant (28px, blanc, weight 700) + sous-titre (table, type de cuisine) + note moyenne si feedbacks existants
- Si pas de cover : fond couleur primaire + initiales centrées

### Pills catégories (sticky)

- Position sticky à `top: 70px` (sous le header)
- Scroll horizontal, scrollbar cachée
- Pill active : fond couleur primaire, texte blanc
- Pill inactive : fond transparent, bordure 1px, texte secondaire
- Hauteur : 36px, padding : 0 14px, border-radius : 99px
- Transition active/inactive : 150ms

### Section featured (si au moins 2 items bestseller ou mis en avant)

- Titre "Sélection du moment" avec séparateur
- Scroll horizontal snap
- Chaque carte : `width: 72%` mobile / `45%` desktop, hauteur `200px`
- Image pleine carte + gradient bas + nom + prix en overlay
- Border-radius : 12px, léger box-shadow

### Dish card

```
┌─────────────────────────────────────────┐
│                                         │
│  [Image 100% × 180px]                   │
│                              [+ 36px]   │  ← Bouton ajout rapide
├─────────────────────────────────────────┤
│  Nom du plat                            │
│  Description courte (1 ligne, ellipsis) │
│  12 500 XAF                             │
└─────────────────────────────────────────┘
```

- Image : `100% × 180px`, `object-fit: cover`, `border-radius: 10px 10px 0 0`
- Bouton `+` : cercle 36px, fond couleur primaire, positionné en bas à droite de l'image (overlap)
- Tap sur la carte → ouvre le bottom sheet détail
- Tap sur `+` → ajoute directement 1 unité (sans variante si aucune, sinon ouvre le sheet)
- Plat indisponible : image en noir et blanc (filter: grayscale(100%)), bouton `+` caché, badge "Indisponible"
- Plat recommandé : badge "⭐ Populaire" en haut à gauche de l'image

### Recherche

- Icône loupe dans le header (droite, à gauche de la cloche) → tap → barre de recherche s'étend en pleine largeur avec animation
- Ou : champ de recherche fixe sous les pills catégories (à décider en implémentation)

---

## 5. Bottom sheet — détail plat

### Comportement

- S'ouvre par-dessus le menu (qui reste visible, assombri derrière)
- Slide-up depuis le bas : spring animation (stiffness 300, damping 30)
- Swipe down pour fermer, ou tap sur le fond assombri
- Handle bar en haut du sheet (40px × 4px, couleur secondaire, border-radius 2px)
- Hauteur : `85vh` max, scroll interne si contenu dépasse

### Layout

```
┌─────────────────────────────────────────┐
│              ━━━━━                      │  ← Handle
├─────────────────────────────────────────┤
│  [Image pleine largeur, 240px]          │
├─────────────────────────────────────────┤
│  CATÉGORIE (eyebrow, 10px, uppercase)   │
│  Nom du plat (28px, weight 700)         │
│  12 500 XAF          [Disponible ✓]     │
│                                         │
│  Description complète du plat           │
│  (texte, sans limite de lignes)         │
├─────────────────────────────────────────┤
│  Taille                                 │  ← Section variante (si existe)
│  ○ Petite        8 000 XAF             │
│  ● Normale      12 500 XAF  ✓          │
│  ○ Grande       16 000 XAF             │
├─────────────────────────────────────────┤
│  Suppléments                            │  ← Section addons (si existent)
│  ☐ Extra sauce        +500 XAF         │
│  ☑ Double portion   +3 000 XAF         │
├─────────────────────────────────────────┤
│  Instructions (optionnel)               │
│  [Ex. : sans oignons, peu épicé…]       │
├─────────────────────────────────────────┤
│  [─]  1  [+]     [Ajouter · 12 500 XAF]│  ← Sticky footer du sheet
└─────────────────────────────────────────┘
```

### Footer sticky du sheet

- Collé au bas du sheet, même quand on scrolle dans le contenu
- Stepper quantité (gauche) + bouton Ajouter (droite, flex 1)
- Bouton Ajouter : couleur primaire, hauteur 52px, border-radius 10px
- Prix mis à jour dynamiquement en fonction variante + addons + quantité

### Allergens (après implémentation feature allergènes)

- Section "Composition" entre description et variantes
- Badges compacts pour chaque allergène présent
- Ingrédients en texte sous les badges

---

## 6. Panier

### Accès

- Tap sur le cart bar flottant → ouvre le bottom sheet panier

### Bottom sheet panier

```
┌─────────────────────────────────────────┐
│              ━━━━━                      │
│  Votre commande              3 articles │
├─────────────────────────────────────────┤
│  [Commandes actives — onglet si existe] │  ← Onglet "Suivi" si commande en cours
├─────────────────────────────────────────┤
│  Poulet braisé · Normale                │  ← Ligne panier
│  + Extra sauce                          │
│  « sans oignons »                       │
│  [─] 2 [+]  [🗑]           25 000 XAF  │
│                                         │
│  Tilapia grillé · Grande                │
│  [─] 1 [+]  [🗑]           18 000 XAF  │
├─────────────────────────────────────────┤
│  [Ajouter d'autres plats]               │  ← Bouton ghost, ferme le sheet
├─────────────────────────────────────────┤
│  Code promo (optionnel)                 │
│  [MIDI20 ____________] [Appliquer]      │
├─────────────────────────────────────────┤
│  Votre nom (optionnel)                  │
│  [Jean-Pierre __________________]       │
│  Téléphone (optionnel)                  │
│  [6 90 00 00 00 ________________]       │
├─────────────────────────────────────────┤
│  Sous-total                43 000 XAF   │
│  Réduction −10%            −4 300 XAF   │
├─────────────────────────────────────────┤
│  [Commander · 38 700 XAF]              │  ← Sticky footer
└─────────────────────────────────────────┘
```

### Comportement

- Lignes panier modifiables (quantité, suppression) directement dans le sheet
- Coupon : champ inline, validation au blur ou tap "Appliquer"
- Réduction affichée en vert si coupon valide, message d'erreur si invalide
- Bouton Commander désactivé pendant l'envoi (texte "Envoi en cuisine…")
- Succès : ferme le sheet, affiche un toast "Commande envoyée ✓", cart bar se vide

---

## 7. Confirmation de commande

### Pas d'écran de confirmation dédié

La commande est envoyée depuis le panier. À la réussite :

1. Sheet panier se ferme avec animation
2. Toast en haut : "Commande envoyée ✓ — La cuisine a reçu votre commande"
3. Cart bar disparaît (panier vidé)
4. Badge sur l'icône cloche du header : "1" (commande active)
5. Tap sur la cloche → ouvre le sheet service avec onglet "Suivi" actif

---

## 8. Suivi de commande

### Accès

- Tap sur badge cloche → sheet service → onglet "Mes commandes"
- Lien direct possible depuis `/menu/[restaurant]/[branch]/order/[orderId]`

### Statuts — 3 étapes (au lieu de 5)

| Étape | Couvre |
|---|---|
| **En attente** | pending + accepted |
| **En préparation** | preparing |
| **Prête** | ready → served |

### Layout dans le sheet service (onglet Suivi)

```
┌─────────────────────────────────────────┐
│  Commande · Table 7           12:34     │
│  ════════════════════════════════════   │
│  ●────────●────────○                   │
│  En attente  En prépa.  Prête          │  ← Stepper 3 étapes
│                                         │
│  Poulet braisé × 2         25 000 XAF  │
│  Tilapia grillé × 1        18 000 XAF  │
│                                         │
│  Total                     43 000 XAF  │
│                                         │
│  [Annuler] (si statut = en attente)     │
├─────────────────────────────────────────┤
│  (commande suivante si plusieurs)       │
└─────────────────────────────────────────┘
```

### Auto-refresh

- Polling toutes les 5s tant que commande non servie
- Quand statut passe à "Prête" : vibration (web vibration API, Android Chrome) + toast "Votre commande est prête !"
- Quand servie : disparaît du suivi après 10s, transition vers feedback

---

## 9. Demandes de service

### Accès

- Tap sur icône cloche dans le header
- Ouvre un bottom sheet "Service & Suivi"

### Bottom sheet service

Deux onglets en haut :

```
[  Demandes  ]  [  Mes commandes  ]
```

**Onglet Demandes :**

```
┌─────────────────────────────────────────┐
│  Que souhaitez-vous ?                   │
│                                         │
│  [🔔] Appeler un serveur       [→]      │
│  [💧] Demander de l'eau        [→]      │
│  [📄] Demander l'addition      [→]      │
│  [🍴] Couverts / autre         [→]      │
│                                         │
│  ── Demandes en cours ──                │
│  💧 Eau plate · il y a 2 min  [🟡]      │
│  🔔 Appel serveur · résolu    [🟢]      │
└─────────────────────────────────────────┘
```

- Tap sur une action → vue de confirmation inline (dans le même sheet, pas de navigation)
- Demande déjà en cours → bouton désactivé, statut affiché

**Sous-vues inline (sans changer d'écran) :**

*Appel serveur :*
```
  [🔔]
  Appeler un serveur
  Un serveur va venir à votre table.
  [Confirmer l'appel]  [Annuler]
```

*Eau :*
```
  [💧]
  Demander de l'eau
  ● Eau plate
  ○ Eau gazeuse
  ○ Peu importe
  [Envoyer]  [Annuler]
```

*Addition :*
```
  [📄]
  Demander l'addition
  Votre serveur viendra encaisser.
  [Confirmer]  [Annuler]
```

*Autre :*
```
  [⋯]
  Autre demande
  [Couverts] [Chaise bébé] [Problème] [Autre]
  (textarea si "Autre" sélectionné)
  [Envoyer]  [Annuler]
```

**Onglet Mes commandes :** voir section 8.

---

## 10. Animations et micro-interactions

### Principes

Toutes les animations doivent paraître physiques. Pas de linear, pas d'ease-in-out générique. Spring ou ease-out rapide.

### Catalogue

| Interaction | Animation |
|---|---|
| Ouverture bottom sheet | translateY(100%) → 0, spring (stiffness 320, damping 32) |
| Fermeture bottom sheet | translateY(0) → 100%, ease-out 220ms |
| Apparition cart bar | translateY(72px) → 0, spring, opacity 0 → 1 |
| Disparition cart bar | translateY(0) → 72px, ease-out 200ms |
| Tap bouton `+` plat | scale 1 → 0.92 → 1, 150ms |
| Ajout au panier | Particule depuis la carte vers le cart bar (optionnel, V2) |
| Changement de quantité dans sheet | Slide horizontal subtil du chiffre (120ms) |
| Passage au statut suivant (tracking) | Cercle stepper fill + pulse 400ms |
| Toast apparition | Slide down depuis le haut + fade-in |
| Chargement initial menu | Skeleton screens (pulsing opacity 0.4 → 0.8) |
| Pull to refresh | Indicateur natif (si supporté) |

### Skeleton screens (état de chargement)

Affichés pendant le fetch initial des données menu :

- Hero : bloc gris `45vh`
- Pills catégories : 4 blocs arrondis de largeur variable
- Dish cards : 6 blocs avec rectangle image + 2 lignes texte

Animation : pulse `opacity 0.5 → 0.9 → 0.5`, 1.4s infinite.

---

## 11. Typographie et couleurs

### Typographie

| Élément | Taille | Poids | Police |
|---|---|---|---|
| Nom restaurant (hero) | 28px | 700 | Display |
| Titre section catégorie | 18px | 700 | Sans |
| Nom plat (card) | 16px | 600 | Sans |
| Nom plat (sheet détail) | 28px | 700 | Display |
| Prix | 14px | 700 | Sans |
| Description | 13px | 400 | Sans |
| Eyebrow / label | 10px | 600 | Sans, uppercase |
| Bouton | 15px | 700 | Sans |

### Couleurs de base (inchangées)

Le système OKLCH existant est conservé. Les templates s'appliquent par-dessus via `data-template`. Aucun changement sur ce point — le redesign est structurel et de layout, pas colorimétrique.

---

## 12. Fichiers impactés

| Fichier | Nature du changement |
|---|---|
| `src/app/menu/[restaurant]/[branch]/page.tsx` | Écran de scan redesigné |
| `src/app/menu/[restaurant]/[branch]/[table]/page.tsx` | Suppression du Home, entrée directe sur menu |
| `src/app/menu/[restaurant]/[branch]/layout.tsx` | Suppression bottom nav, ajout header |
| `src/app/menu/guest.css` | Refonte quasi-complète |
| `src/components/menu/guest-experience.tsx` | Refonte structure : suppression 4 vues (home/menu/service/requests), bottom sheets |
| `src/components/menu/guest-ordering.tsx` | Dish cards redesignées, bottom sheet détail |
| `src/components/menu/cart-provider.tsx` | Inchangé (logique) |
| `src/components/order-status-stepper.tsx` | Simplification 5 → 3 étapes |
| Nouveau : `src/components/menu/bottom-sheet.tsx` | Composant réutilisable bottom sheet |
| Nouveau : `src/components/menu/scan-screen.tsx` | Écran de scan |
| Nouveau : `src/components/menu/service-sheet.tsx` | Sheet service + suivi |
| Nouveau : `src/components/menu/cart-sheet.tsx` | Sheet panier |
| Nouveau : `src/components/menu/dish-sheet.tsx` | Sheet détail plat |
| Nouveau : `src/components/menu/cart-bar.tsx` | Barre flottante panier |
| Nouveau : `src/components/menu/menu-header.tsx` | Header fixe avec cloche |
| Nouveau : `src/components/menu/menu-hero.tsx` | Hero cover restaurant |
| Nouveau : `src/components/menu/dish-card.tsx` | Carte plat redesignée |
| Nouveau : `src/components/menu/skeleton.tsx` | Skeleton screens |

---

## 13. Ordre d'implémentation

Chaque étape est indépendante et livrable séparément.

### Étape 1 — Écran de scan
Fichiers : `scan-screen.tsx` + mise à jour `page.tsx` (branch sans table)
Résultat : écran scan animé, bloquant, branded

### Étape 2 — Header + suppression bottom nav
Fichiers : `menu-header.tsx`, `layout.tsx`, `guest.css` (retrait bottom nav)
Résultat : nouvelle navigation, cloche avec badge

### Étape 3 — Hero + structure menu
Fichiers : `menu-hero.tsx`, `guest-experience.tsx`, `guest.css`
Résultat : cover restaurant, layout menu sans Home step

### Étape 4 — Dish cards redesignées + skeleton
Fichiers : `dish-card.tsx`, `skeleton.tsx`, `guest-ordering.tsx`
Résultat : cartes avec grandes images, loading state

### Étape 5 — Composant bottom sheet
Fichiers : `bottom-sheet.tsx`
Résultat : composant réutilisable avec spring animation, swipe-to-close

### Étape 6 — Sheet détail plat
Fichiers : `dish-sheet.tsx`, mise à jour `guest-ordering.tsx`
Résultat : détail plat en bottom sheet, plus de vue dédiée

### Étape 7 — Cart bar + sheet panier
Fichiers : `cart-bar.tsx`, `cart-sheet.tsx`
Résultat : barre flottante, panier en sheet

### Étape 8 — Sheet service + suivi
Fichiers : `service-sheet.tsx`, `order-status-stepper.tsx` (3 étapes)
Résultat : toutes les demandes et le tracking dans un seul sheet

### Étape 9 — Animations et polish
Fichiers : `guest.css`, tous les composants
Résultat : transitions spring, skeletons, micro-interactions
