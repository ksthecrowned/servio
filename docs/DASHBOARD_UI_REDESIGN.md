# Servio — Spec redesign UI dashboard manager

> Cible UI/UX du back-office manager. Approche : **regroupement IA + polish** (mêmes routes, nav groupée, états explicites).  
> Diagnostic : [`docs/DASHBOARD_MANAGER_AUDIT.md`](./DASHBOARD_MANAGER_AUDIT.md) · miroir guest : [`docs/UI_REDESIGN.md`](./UI_REDESIGN.md)  
> Dernière mise à jour : 2026-12-01

---

## Table des matières

1. [Principes directeurs](#1-principes-directeurs)
2. [Navigation & shell](#2-navigation--shell)
3. [Vue d’ensemble](#3-vue-densemble) *(états complets)*
4. [Commandes](#4-commandes) *(états complets)*
5. [Menu](#5-menu) *(états complets)*
6. [Statistiques](#6-statistiques) *(états complets)*
7. [Réservations](#7-réservations)
8. [Tables](#8-tables)
9. [Offres](#9-offres)
10. [Apparence](#10-apparence)
11. [Personnel](#11-personnel)
12. [QR codes](#12-qr-codes)
13. [Paramètres & succursales](#13-paramètres--succursales)
14. [Mobile](#14-mobile)
15. [Typographie, couleur, motion](#15-typographie-couleur-motion)
16. [Composants partagés](#16-composants-partagés)
17. [Fichiers impactés](#17-fichiers-impactés)
18. [Ordre d’implémentation](#18-ordre-dimplémentation)

---

## 1. Principes directeurs

**Service-first.** Pendant le service, le manager doit voir l’état de la salle et des commandes en < 3 secondes. La config ne doit pas polluer le chemin critique.

**Une action principale par écran.** Ex. Menu → “Ajouter un plat” ; Offres → “Nouvelle offre” ; QR → “Imprimer”.

**États honnêtes.** Chaque page critique spécifie : **vide / chargé / erreur / premium lock / mobile**. Pas de “blanc” pendant le fetch : skeleton ou placeholder.

**Continuité Servio.** Accent brand cuivre/orange (`--brand`), copy FR Congo/FCFA, même sérieux que le redesign guest — densité “poste de travail”, pas food-immersive.

**Pas de routes fantômes.** Les gaps (succursales, delete menu, etc.) sont des features à brancher ; l’UI ne promet rien qui n’a pas d’action serveur.

**YAGNI.** Pas de plan de salle 2D, pas de POS caisse dans le dashboard, pas de workflow cuisine manager (reste staff).

---

## 2. Navigation & shell

### Objectif
Réduire la charge des 11 liens plats sans changer les URLs.

### Nav groupée (desktop)

```
┌──────────────────┐
│  Servio          │
│                  │
│  SERVICE         │
│  ▸ Vue d’ensemble│
│    Commandes     │
│    Réservations  │
│    Tables        │
│                  │
│  CATALOGUE       │
│    Menu          │
│    Offres        │
│    QR codes      │
│                  │
│  ÉQUIPE          │
│    Personnel     │
│                  │
│  INSIGHTS        │
│    Statistiques  │
│                  │
│  CONFIG          │
│    Apparence     │
│    Paramètres    │
│                  │
│ ───────────────  │
│  Nom resto  [☾]  │
│  Rôle            │
│  Se déconnecter  │
└──────────────────┘
```

### Règles
- Labels de groupe : `text-xs uppercase tracking-wide text-muted-foreground`, non cliquables
- Item actif : `bg-accent` + barre gauche 2px `brand` (différence vs guest, densité ops)
- Optionnel P2 : pastille compteur sur Commandes (= open count) et Tables (= non available)

### Mobile
- Drawer conserve les **mêmes groupes** avec séparateurs
- Top bar : BrandMark + hamburger + indicateur “Live” (dot) si la page poll

### Dead-end succursale (global)
Composant partagé `NoBranchCallout` :

```
┌─────────────────────────────────────────────┐
│  Aucune succursale                          │
│  Créez une succursale pour ajouter tables,  │
│  staff et QR.                               │
│                                             │
│  [ Créer une succursale ]  → /dashboard/    │
│                              settings#branches
└─────────────────────────────────────────────┘
```

Remplace les textes morts actuels sur overview, tables, staff, menu specials, etc.

---

## 3. Vue d’ensemble

**Route :** `/dashboard`  
**Job :** “Que se passe-t-il maintenant ?” + briefing.

### Maquette — chargé (desktop)

```
┌──────────────────────────────────────────────────────────────┐
│ Bonjour                                                      │
│ Chez Mara — vue en direct · maj. il y a 8 s                  │
│                                                              │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐ │
│ │ Cmd jour │ │ En cours │ │ Tables   │ │ CA du jour       │ │
│ │    24    │ │    7     │ │  12/20   │ │  486 000 FCFA    │ │
│ └──────────┘ └──────────┘ └──────────┘ └──────────────────┘ │
│                                                              │
│ ┌─ Briefing de service ───────────────────────────────────┐ │
│ │ Message → [succursale ▾]  [ Envoyer à l’équipe ]        │ │
│ │ ── Aujourd’hui (24 h) ──                                │ │
│ │ « Priorité desserts, rupture Ndolé » · Amina · 12 min   │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                              │
│ ┌─ Commandes en direct ─────────────── Voir tout → ───────┐ │
│ │ #1042  Poisson braisé ×2 · T3     18 500  [Préparation] │ │
│ │ #1041  Ndolé ×1 · T7              6 000   [Prête]       │ │
│ │ (ligne entière cliquable → /dashboard/orders)           │ │
│ └─────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

### États

| État | UI |
|------|-----|
| **Chargement** | 4 skeletons KPI + 2 blocs skeleton (briefing, feed) |
| **Chargé** | Maquette ci-dessus |
| **Vide commandes** | Empty dans le feed : “Scannez les QR des tables — les commandes apparaîtront ici.” + lien QR |
| **Sans branche** | `NoBranchCallout` à la place du briefing ; KPI tables = 0 |
| **Essai / renouvellement** | Bannière existante, inchangée fonctionnellement ; style `border-brand/30` pour essai actif, `destructive` si expiré |
| **Erreur** | Banner soft “Impossible de charger le live. Réessayez.” + bouton refresh |
| **Mobile** | KPI 2×2 ; briefing full width ; feed stacked ; CTA “Voir tout” sticky sous le titre |

### Copy
- Remplacer “Envoyés aujourd'hui” par **“Dernières 24 heures”**

### Hors scope
- Pas de graphiques sur l’overview (insights = analytics)
- Pas d’acceptation de commande ici

---

## 4. Commandes

**Route :** `/dashboard/orders`  
**Job :** Surveiller et annuler ; pas remplacer la cuisine.

### Maquette — chargé

```
┌──────────────────────────────────────────────────────────────┐
│ Commandes                                                    │
│ Suivi live · maj. 5 s                                        │
│                                                              │
│ [Recherche n° ou table………]                                   │
│                                                              │
│ ┌ Tabs ────────────────────────────────────────────────────┐ │
│ │ Toutes(50) En cours(7) Attente Préparation Prêtes …     │ │
│ └──────────────────────────────────────────────────────────┘ │
│                                                              │
│ #1042 · Table 3 · Centre-ville · 12:41                       │
│ Poisson braisé ×2 (Grand) · note: sans piment                │
│ 18 500 FCFA                          [Préparation] [Annuler] │
│ ──────────────────────────────────────────────────────────── │
│ #1041 · Table 7 · …                                          │
└──────────────────────────────────────────────────────────────┘
```

### États

| État | UI |
|------|-----|
| **Chargement** | Tabs skeleton + 5 rows skeleton |
| **Chargé** | Liste + compteurs sur tabs |
| **Filtre vide** | “Aucune commande dans cet état.” + lien “Voir toutes” |
| **Erreur** | Message + retry |
| **Mobile** | Tabs scroll horizontal ; Annuler en full-width sous la carte |

### Règles
- Tabs : `role="tablist"` / `aria-selected` (remplace pills links ou wraps links avec sémantique)
- Lignes overview → `?status=open` ou deep-link futur
- Annulation : garder contrôle existant ; confirmer si pas déjà

---

## 5. Menu

**Route :** `/dashboard/menu`  
**Job :** Maintenir le catalogue servi aux clients QR.

### Maquette — chargé

```
┌──────────────────────────────────────────────────────────────┐
│ Menu                                    [ + Ajouter ▾ ]      │
│ Catégories, plats, photos, disponibilité                     │
│   ▾ Plat  ·  Catégorie  ·  Plat du jour                      │
│                                                              │
│ ┌─ Plats du jour (aujourd’hui) ─────────────────────────────┐│
│ │ [chip] Poisson du chef — 9 000 · Centre  [Retirer]        ││
│ └───────────────────────────────────────────────────────────┘│
│                                                              │
│ Entrées                                          3 plats     │
│ ┌─────┬────────────────────────────────┬───────┬───────────┐ │
│ │ img │ Ndolé                          │ 6 000 │ [●] dispo │ │
│ │     │ Veg · Best-seller · 2 var.     │       │ Modifier  │ │
│ │     │                                │       │ Options   │ │
│ └─────┴────────────────────────────────┴───────┴───────────┘ │
│ …                                                            │
└──────────────────────────────────────────────────────────────┘
```

### États

| État | UI |
|------|-----|
| **Chargement** | Header + 3 category skeletons |
| **Catalogue vide** | Empty guidé : 1) Créer une catégorie 2) Ajouter un plat 3) Imprimer les QR — CTAs séquentiels |
| **Chargé** | Liste par catégorie ; toggle dispo **immédiat** (branche `toggleMenuItemAvailability`) |
| **Upload image erreur** | Toast / inline “Image non envoyée (max …)” |
| **Sans branche** | Plats du jour : `NoBranchCallout` ; reste du menu OK (categories restaurant-scoped) |
| **Mobile** | Toggle + Modifier empilés ; menu “Ajouter” = bottom sheet |

### Actions à exposer
- Toggle dispo one-tap (P0)
- Archive / supprimer plat (confirm) (P1)
- Renommer / supprimer catégorie vide (P1)
- Formulaires d’ajout dans **dialog / sheet**, plus empilés en haut de page

---

## 6. Statistiques

**Route :** `/dashboard/analytics`  
**Job :** Comprendre CA, bestsellers, feedback — pas un BI.

### Maquette — chargé

```
┌──────────────────────────────────────────────────────────────┐
│ Statistiques                                                 │
│ Chez Mara · source : 1 000 dernières commandes max           │
│                                                              │
│ Période : ( Aujourd’hui | 7 j | 30 j | Personnalisé )        │
│                                                              │
│ ┌─ CA ──────────────────┐  ┌─ Commandes ──────────────────┐  │
│ │  1 240 000 FCFA       │  │  terminées 182 · annul. 9    │  │
│ │  ▁▂▃▅▄▆▇  (7 j)       │  │                              │  │
│ └───────────────────────┘  └──────────────────────────────┘  │
│                                                              │
│ Top plats          Clients         Avis (moy.)               │
│ 1. Ndolé 42        Fidèles 28      Nourriture 4,2            │
│ 2. Poisson 31      1ère fois 61    Service 3,9               │
│                                                              │
│ À améliorer                                                  │
│ « Attente trop longue sur T5 »                               │
└──────────────────────────────────────────────────────────────┘
```

### États

| État | UI |
|------|-----|
| **Chargement** | Skeletons cards |
| **Chargé** | Maquette ; caption source obligatoire |
| **Vide total** | “Pas encore de ventes — les stats apparaîtront après les premières commandes QR.” |
| **Erreur** | Conserver message error + retry |
| **Mobile** | Période en select ; sparkline pleine largeur ; sections empilées |

### Règles
- Un seul petit graphique (sparkline ou barres 7j) — pas un dashboard Looker
- Expliciter le plafond 1000 commandes dans l’UI
- Export CSV = P2

---

## 7. Réservations

**Job :** Créer et faire avancer le statut du jour.

### Maquette

```
┌──────────────────────────────────────────────────────────────┐
│ Réservations                         [ + Nouvelle résa ]     │
│                                                              │
│ Formulaire (ou sheet) : nom, tél, covers, date/heure,        │
│ branche, table opt., notes                                   │
│                                                              │
│ Mardi 2 décembre                                             │
│ ┌──────────────────────────────────────────────────────────┐ │
│ │ 19:30  Amina M. · 4 pers. · T5 · Confirmée               │ │
│ │ [ Installée ] [ Absent ] [ Annuler ]                     │ │
│ └──────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘
```

### Wire rules
- Empty inchangé (déjà bon) + CTA primaire
- **Confirm dialog** avant Annuler / Absent
- Erreurs action : toast destructif
- P1 : édition ; P2 : historique passé

---

## 8. Tables

### Maquette

```
┌──────────────────────────────────────────────────────────────┐
│ Tables                               [ + Ajouter une table ] │
│ Filtre branche : [ Toutes ▾ ]                                │
│                                                              │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐                 │
│ │ Table 3    │ │ Table 4    │ │ Table 5    │                 │
│ │ Occupée    │ │ Libre      │ │ Addition   │                 │
│ │ Serveur ▾  │ │ ⚠ Aucun    │ │ Serveur ▾  │                 │
│ │ Résa 20:00 │ │            │ │            │                 │
│ │ … Renommer │ │            │ │            │                 │
│ └────────────┘ └────────────┘ └────────────┘                 │
└──────────────────────────────────────────────────────────────┘
```

### Rules
- `NoBranchCallout` si pas de branche
- Highlight `⚠ Aucun` serveur (border brand/warning)
- Menu ⋯ : Renommer / Archiver (P1)
- Garder refresh 8s

---

## 9. Offres

### Maquette

```
┌──────────────────────────────────────────────────────────────┐
│ Offres                               [ Nouvelle offre ]      │
│ Réductions FCFA + codes promo clients                        │
│                                                              │
│ Lunch -10% · Active · 01/12 → 31/12                          │
│ Coupons : LUNCH10 (12/50) [Désactiver]  [ + code ]           │
└──────────────────────────────────────────────────────────────┘
```

### Rules
- Ne lister dans le select **que** les types orderables (% / flat) ; legacy en “Autres (non supportés)” ou masqués
- Dates et statut toujours visibles
- Empty : CTA unique “Créer une offre”

---

## 10. Apparence

### Maquette

```
┌──────────────────────────────────────────────────────────────┐
│ Apparence                    [ Voir le menu en ligne → ]     │
│                                                              │
│ Templates (grille) · 🔒 premium badge                        │
│ Couleur primaire [■]  Police [▾]                             │
│ [ Enregistrer ]                                              │
└──────────────────────────────────────────────────────────────┘
```

### Rules
- Preview : si pas de table, lien `/menu/{slug}/{branch}` (écran scan) plutôt que cacher le CTA
- État **premium lock** : cards grisées + tooltip “Inclus Business / essai”
- P2 : panneau preview live

---

## 11. Personnel

### Maquette

```
┌──────────────────────────────────────────────────────────────┐
│ Personnel                                                    │
│                                                              │
│ ┌─ Connexion ─┐  QR + URL + code resto (existant)            │
│ └─────────────┘                                              │
│ [ + Ajouter un membre ]                                      │
│                                                              │
│ Amina · Serveur · Centre · Actif [toggle]  [ Reset PIN ]     │
└──────────────────────────────────────────────────────────────┘
```

### Rules
- `NoBranchCallout` si besoin
- Reset PIN (P1) avec confirm + affichage one-time
- Garder copy “gérant ≠ PIN”

---

## 12. QR codes

### Maquette

```
┌──────────────────────────────────────────────────────────────┐
│ QR codes                             [ Imprimer tous ]       │
│                                                              │
│ Succursale Centre-ville                                      │
│ ┌────┐ ┌────┐ ┌────┐                                         │
│ │ QR │ │ QR │ │ QR │                                         │
│ │ T1 │ │ T2 │ │ T3 │                                         │
│ │PNG │ │PNG │ │PNG │                                         │
│ └────┘ └────┘ └────┘                                         │
└──────────────────────────────────────────────────────────────┘
```

### Rules
- Empty tables → CTA “Ajouter une table” → `/dashboard/tables`
- Print : nom resto + label table plus grand (P2 logo)

---

## 13. Paramètres & succursales

### Maquette

```
┌──────────────────────────────────────────────────────────────┐
│ Paramètres                                                   │
│                                                              │
│ [ Profil ]  [ Succursales ]  [ Facturation (bientôt) ]       │
│                                                              │
│ Profil : logo, cover, nom, tél, description, taxes (actuel)  │
│                                                              │
│ Succursales :                                                │
│  Centre-ville · active · 12 tables                           │
│  [ + Ajouter une succursale ]  nom, slug, adresse opt.       │
└──────────────────────────────────────────────────────────────┘
```

### Rules
- **P0 produit** : CRUD branches minimal (create + rename + deactivate)
- Ancrage `#branches` pour `NoBranchCallout`
- Pas de self-serve billing dans cette spec (copy contact Servio OK)

---

## 14. Mobile

| Pattern | Règle |
|---------|--------|
| Nav | Drawer groupé |
| KPI | Grille 2 colonnes |
| Filtres / tabs | Scroll horizontal, pas wrap chaotique |
| Forms lourds | Sheet / dialog plein écran |
| Primary CTA | Sticky bas ou header right |
| Touch | Cibles ≥ 44px ; toggles dispo généreux |

Pas de layout desktop compressé : les pages critiques ont une variante mobile dans les états ci-dessus.

---

## 15. Typographie, couleur, motion

### Alignement design system existant
- Conserver CSS variables shadcn + `--brand`
- Fonts shell : garder Geist pour le dashboard (ops) — différencier volontairement du guest display font
- Accent actions primaires : `brand` (pas purple gradient)

### Densité
- Cards : padding légèrement réduit vs marketing (`p-4` content)
- Listes : rows `py-3`, séparateurs `border-border`
- Éviter multi-shadows / glow / pills décoratives

### Motion
- 2–3 motions max dashboard :
  1. Fade-in soft du contenu après skeleton
  2. Pulse discret du dot “Live”
  3. Sheet/dialog enter (existant Radix)
- `prefers-reduced-motion` : désactiver pulse

---

## 16. Composants partagés

| Composant | Rôle |
|-----------|------|
| `DashboardNav` | Nav groupée desktop + mobile |
| `NoBranchCallout` | Dead-end → settings#branches |
| `PageHeader` | Titre + sous-titre + optional live + primary CTA |
| `DashboardSkeleton` | Patterns KPI / list / cards |
| `ConfirmActionDialog` | Annuler résa, delete plat, reset PIN |
| `EmptyState` | Icon + titre + description + CTA (unifier) |
| `PeriodToggle` | Analytics |
| `AvailabilityToggle` | Menu one-tap |

---

## 17. Fichiers impactés

```
src/components/dashboard/sidebar-nav.tsx      → groupes
src/components/dashboard/mobile-nav.tsx       → groupes
src/app/dashboard/layout.tsx                  → Page shell tweaks
src/app/dashboard/page.tsx                    → liens, copy, skeletons
src/app/dashboard/orders/page.tsx             → tabs, search
src/app/dashboard/menu/page.tsx               → layout, toggle, empty
src/app/dashboard/analytics/page.tsx          → période, sparkline, caption
src/app/dashboard/tables/page.tsx             → callout, highlight
src/app/dashboard/reservations/page.tsx       → confirm
src/app/dashboard/staff/page.tsx              → reset PIN
src/app/dashboard/settings/page.tsx           → onglet branches
src/app/dashboard/offers/page.tsx             → types orderables
src/app/dashboard/branding/page.tsx           → preview fallback
src/app/dashboard/qr/page.tsx                 → empty CTA
src/app/actions/branches.ts                   → NEW (P0)
(+ loading.tsx optionnels par segment)
```

---

## 18. Ordre d’implémentation

### Phase A — Débloqueurs (P0)
1. CRUD succursales + `NoBranchCallout`
2. Toggle disponibilité menu one-tap

### Phase B — IA & live (P1 UX)
3. Nav groupée desktop/mobile + `PageHeader`
4. Overview : liens feed, copy 24h, skeletons
5. Orders : tabs + recherche simple

### Phase C — Catalogue & ops
6. Menu : dialogs d’ajout, empty guidé, archive/delete
7. Tables : highlight sans serveur, rename/archive
8. Réservations : confirm dialogs
9. Staff : reset PIN

### Phase D — Insights & polish
10. Analytics : période + sparkline + caption
11. Offres : cleanup types ; Branding preview fallback ; QR empty CTA
12. Motion live dot + reduced-motion
13. (P2) Export, print brandé, switcher resto

---

## Critères de done (spec)

- [ ] Aucun écran ne dit “créez une succursale” sans CTA
- [ ] Nav lisible en ≤ 5 groupes
- [ ] Overview / Orders / Menu / Analytics : skeletons + empty + erreur documentés et implémentés
- [ ] Toggle dispo menu sans ouvrir le dialog d’édition
- [ ] Analytics explique sa source de données
- [ ] Mobile : CTAs et tabs utilisables au pouce

---

*Fin de spec. Prochaine étape après validation : plan d’implémentation détaillé (writing-plans) puis PR par phase.*
