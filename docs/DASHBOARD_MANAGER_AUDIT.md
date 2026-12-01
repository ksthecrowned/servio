# Servio — Audit dashboard manager

> Diagnostic page par page de `/dashboard/**` (UI/UX + couverture fonctionnelle).  
> Complète `docs/DASHBOARD_UI_REDESIGN.md` (cible) et fait écho à `docs/UI_REDESIGN.md` (guest).  
> Dernière mise à jour : 2026-12-01  
> Approche : **regroupement IA + polish** (nav groupée, mêmes URLs, gaps CRUD documentés).

---

## Table des matières

1. [Synthèse](#1-synthèse)
2. [Méthode & barème](#2-méthode--barème)
3. [Shell & navigation](#3-shell--navigation)
4. [Vue d’ensemble](#4-vue-densemble)
5. [Commandes](#5-commandes)
6. [Réservations](#6-réservations)
7. [Tables](#7-tables)
8. [Menu](#8-menu)
9. [Offres](#9-offres)
10. [Apparence](#10-apparence)
11. [Personnel](#11-personnel)
12. [Statistiques](#12-statistiques)
13. [QR codes](#13-qr-codes)
14. [Paramètres](#14-paramètres)
15. [Matrice de couverture](#15-matrice-de-couverture)
16. [Priorités P0–P2](#16-priorités-p0p2)
17. [Fichiers concernés](#17-fichiers-concernés)

---

## 1. Synthèse

Le dashboard manager est un **vrai back-office ops** branché Supabase (pas une coquille). Il couvre bien le cœur Servio : menu → QR → commande → staff, avec briefing de service et monitoring live.

| Dimension | Note | Lecture |
|-----------|------|---------|
| UI / UX globale | **6,5 / 10** | Utilisable, cohérent shadcn, peu d’identité, nav plate, peu d’états de chargement |
| Couverture fonctionnelle MVP | **7,5 / 10** | Solide sur catalogue, QR, staff, live ; faible sur branches, analytics, cycle de vie |
| Maturité “POS manager” | **5,5 / 10** | Pas un concurrent Toast/Lightspeed ; aligné MVP QR-ordering |

**Forces**
- Copy FR ancrée Congo / FCFA
- Formulaires branchés E2E (`useActionState` / server actions)
- Live polling là où le service compte (overview, commandes, tables)
- Lien clair manager → guest / staff (branding, menu, QR, briefings, assignation serveur)

**Faiblesses structurelles**
- 11 items de nav sans regroupement
- Dead-ends “créez une succursale” sans CTA in-dashboard
- Ops destructives / cycle de vie incomplets (tables, catégories, plats)
- Analytics en lignes label/valeur, plafond 1000 commandes, pas de période libre
- Esthétique générique SaaS (cards + Geist), faible hiérarchie hors KPI

---

## 2. Méthode & barème

Pour chaque page :

| Critère | Ce qui est évalué |
|---------|-------------------|
| **UX** | Hiérarchie, densité, CTAs, empty/error/loading, mobile, accessibilité |
| **Fonctionnel** | Lecture / écriture réelle, actions manquantes, stubs, gated premium |
| **Fit service** | Utile pendant un coup de feu vs pure config |

Notes : **1–10**. Priorités : **P0** (bloquant ou dead-end), **P1** (fort ROI UX/ops), **P2** (polish / différenciation).

Sources : `src/app/dashboard/**`, `src/components/dashboard/**`, actions associées. Pas de mock data observé sous dashboard.

---

## 3. Shell & navigation

**Fichiers :** `layout.tsx`, `sidebar-nav.tsx`, `mobile-nav.tsx`

| | Score |
|--|-------|
| UX | 7 |
| Fonctionnel | 7 |

**État actuel**
- Desktop : aside fixe w-64, BrandMark, 11 liens plats, theme toggle, nom resto, rôle, logout
- Mobile : top bar + drawer (scroll lock, `aria-expanded`, ferme au change de route)
- Auth : `requireCurrentRestaurant()` — 1ère membership seulement (commentaire MVP)

**Constat UI**
- Pattern shadcn correct, actif clair
- Pas de groupes → charge cognitive
- Pas de breadcrumb / search / switch restaurant

**Gaps**
- Multi-restaurant switcher
- Indication “live” / dernière synchro
- Groupes Service / Catalogue / Équipe / Insights / Config (voir redesign)

---

## 4. Vue d’ensemble

**Route :** `/dashboard` · `page.tsx`  
**Refresh :** 8s

| | Score |
|--|-------|
| UX | 7 |
| Fonctionnel | 8 |
| Fit service | 9 |

**Couvert**
- 4 KPI : commandes du jour, en cours, tables occupées, CA du jour
- Bannières essai / renouvellement (`loadPlanAccess`)
- Briefing de service (form + historique 24h) → écrans staff
- Liste “Commandes en direct” (8 dernières), read-only

**UX**
- Titre “Bonjour” + sous-titre live : clair
- KPI cards lisibles
- Label “Envoyés aujourd'hui” alors que la fenêtre est 24h (incohérence copy)
- Lignes commandes **non cliquables** vers `/dashboard/orders`
- Pas de skeleton au 1er paint

**États observés**
| État | Comportement |
|------|----------------|
| Chargé | KPI + briefing + feed |
| Vide commandes | Copy QR utile |
| Sans branche | “Créez d'abord une branche.” sans CTA |
| Essai / renouvellement | Bannières conditionnelles |
| Loading | Aucun `loading.tsx` |
| Erreur query | Non surfacingée sur cette page |

**P0/P1**
- P1 : liens feed → commandes ; corriger copy 24h
- P1 : CTA ou lien si pas de branche
- P2 : skeletons ; sparkline CA ; alertes “tables sans serveur”

---

## 5. Commandes

**Route :** `/dashboard/orders` · refresh 5s

| | Score |
|--|-------|
| UX | 7 |
| Fonctionnel | 6 |
| Fit service | 8 |

**Couvert**
- Filtres pill : Toutes / En cours / En attente / Préparation / Prêtes / Terminées / Annulées
- Détail : items, variants, notes, table, branche, montant
- Action : **annuler** uniquement (`CancelOrderControl`)

**Constat**
- Monitoring manager correct ; le workflow accept/prepare/ready reste volontairement côté staff
- Pills = links, pas tabs sémantiques (`role="tablist"`)
- Limite 50, pas de recherche n° / table
- Pas d’export

**États**
| État | Comportement |
|------|----------------|
| Liste vide (filtre) | Message muted générique |
| Annulée | Raison affichée, montant barré |
| Loading | Aucun skeleton |

**P1** : recherche + compteurs par filtre  
**P2** : détail drawer ; tabs a11y

---

## 6. Réservations

**Route :** `/dashboard/reservations`

| | Score |
|--|-------|
| UX | 7,5 |
| Fonctionnel | 7 |
| Fit service | 7 |

**Couvert**
- Création (nom, tél, covers, datetime, branche, table opt., notes) → status `confirmed`
- Liste à partir d’aujourd’hui, groupée par date
- Actions : Installée / Absent / Annuler

**Constat**
- Meilleur empty state du dashboard (icône `CalendarDays`)
- Pas de confirmation avant cancel / no-show
- Pas de bouton “Confirmer” (status `confirmed` à la création ; `pending` non exposé en UI)
- Pas d’édition après création
- Pas de vue “passées”

**États**
| État | |
|------|--|
| Vide | Icon + copy |
| Sans branche/tables | Form conditionné |
| Erreur action | Peu visible côté status buttons |

**P1** : confirm dialogs ; édition légère  
**P2** : filtre passé / no-show rate

---

## 7. Tables

**Route :** `/dashboard/tables` · refresh 8s

| | Score |
|--|-------|
| UX | 7 |
| Fonctionnel | 6,5 |
| Fit service | 9 |

**Couvert**
- Ajout table (branche + label)
- Grille statut (`TABLE_STATUS_LABEL` + variants)
- Chip résa du jour
- Assignation serveur (`TableWaiterSelect`)

**Gaps**
- Pas d’édition / suppression / réordonner
- Empty “créez une succursale” sans CTA
- Pas de plan de salle spatial (liste en cards OK pour MVP)

**P0** : dead-end branche → documenté + CTA vers onboarding/settings branches (feature à ajouter)  
**P1** : rename / archive table  
**P2** : filtre par branche ; highlight “sans serveur”

---

## 8. Menu

**Route :** `/dashboard/menu`

| | Score |
|--|-------|
| UX | 6,5 |
| Fonctionnel | 8 |
| Fit service | 6 |

**Couvert (fort)**
- Plats du jour (add/remove, expire à minuit)
- Catégories + items (photo, allergènes, veg/bestseller/dispo)
- Edit dialog + variants/addons

**Gaps**
- `toggleMenuItemAvailability` existe en action **mais non branché** en UI one-tap
- Pas de delete item / rename-delete catégorie
- Page longue : formulaires add empilés au-dessus de la liste (scroll lourd)
- `alt=""` sur thumbnails

**États critiques à spécifier (redesign)**
- Catalogue vide → onboarding guidé “1 catégorie → 1 plat → QR”
- Plat indisponible → toggle immédiat
- Erreur upload image

**P0** : toggle dispo one-tap  
**P1** : archive/delete ; alléger layout (drawer “Ajouter”)  
**P2** : drag sort ; alts images

---

## 9. Offres

**Route :** `/dashboard/offers`

| | Score |
|--|-------|
| UX | 7 |
| Fonctionnel | 7 |
| Fit service | 4 |

**Couvert**
- Création / édition offre (dialog)
- Coupons : code, limite, active/inactive
- Types % / flat orderables ; legacy types warn

**Gaps**
- BOGO / combo / happy_hour surtout labels
- Pas de delete offre
- Peu de preview “ce que voit le client”

**P1** : désactiver clairement + dates visibles  
**P2** : types avancés ou les retirer de l’UI

---

## 10. Apparence

**Route :** `/dashboard/branding`

| | Score |
|--|-------|
| UX | 7,5 |
| Fonctionnel | 8 |
| Fit service | 3 |

**Couvert**
- Templates DB + couleur + police
- Premium lock via plan / trial
- Lien preview menu (1ère branche / 1ère table)

**Constat**
- Bon pont vers l’expérience guest
- Preview dépend d’une table existante (sinon pas de lien)

**P1** : preview même sans table (URL branche)  
**P2** : live preview pane

---

## 11. Personnel

**Route :** `/dashboard/staff`

| | Score |
|--|-------|
| UX | 8 |
| Fonctionnel | 8 |
| Fit service | 7 |

**Couvert**
- QR / URL / code resto pour login staff
- Add waiter / kitchen / cashier + PIN
- Toggle `is_active` (déco immédiate)
- Copy claire : manager ≠ PIN

**Gaps**
- Pas d’édition nom/PIN/rôle après création (reset PIN ?)
- Pas de delete (désactivation = OK MVP)

**P1** : reset PIN  
**P2** : filtres rôle / branche

---

## 12. Statistiques

**Route :** `/dashboard/analytics`

| | Score |
|--|-------|
| UX | 5,5 |
| Fonctionnel | 6,5 |
| Fit service | 5 |

**Couvert**
- CA J / 7j / 30j
- Compteurs statuts (sur ≤1000 orders)
- Top 5 plats
- Clients 1ère vs fidèles
- Coupons / réductions
- Feedback moyennes + verbatims

**Constat**
- Données réelles, présentation plate
- Pas de date picker, chart, export
- Mix “lifetime capped” et fenêtres glissantes peu explicité

**États**
| État | |
|------|--|
| Erreur orders | Message destructive |
| Pas d’avis | Empty copy claire |
| Pas de ventes | Empty top plats |

**P1** : période explicite + 1–2 graphiques simples + caption source  
**P2** : export CSV ; drill-down plat

---

## 13. QR codes

**Route :** `/dashboard/qr`

| | Score |
|--|-------|
| UX | 8 |
| Fonctionnel | 9 |
| Fit service | 6 |

**Couvert**
- QR par table (URL menu complète)
- Download PNG, print-all, styles print

**Gaps**
- Empty table : copy seulement
- Pas de branding sur le QR imprimé (logo resto)

**P2** : template print avec logo / nom table plus grand

---

## 14. Paramètres

**Route :** `/dashboard/settings`

| | Score |
|--|-------|
| UX | 7 |
| Fonctionnel | 5,5 |
| Fit service | 2 |

**Couvert**
- Nom, tél, description, logo, cover
- Tax % , service charge %

**Gaps majeurs**
- Pas de CRUD branches / horaires / adresse
- Pas de multi-restaurant
- Pas de facturation / plan self-serve (copy “contactez Servio” ailleurs)

**P0** : admin branches (sinon dead-ends partout)  
**P1** : horaires d’ouverture si utilisés côté guest  
**P2** : switcher resto dans le shell

---

## 15. Matrice de couverture

| Capacité | État |
|----------|------|
| Briefing service | E2E |
| Monitoring commandes | E2E read |
| Annulation commande | E2E |
| Réservations CRUD status | E2E create + status (pas edit) |
| Tables add + assign waiter | E2E (pas edit/delete) |
| Menu + modifiers + specials | E2E (pas delete ; toggle dispo UI manquant) |
| Offres + coupons | E2E partiel (types avancés) |
| Branding + preview | E2E + gate premium |
| Staff + login QR | E2E |
| Analytics agrégées | Read partiel |
| QR generate/print | E2E |
| Profil + taxes | E2E |
| Branches admin | **Absent dashboard** |
| Multi-restaurant | **Absent** (1ère membership) |
| Order workflow manager | **Hors scope** (staff) |

---

## 16. Priorités P0–P2

### P0
1. Admin / CTA **succursales** (lever tous les dead-ends)
2. Menu : **toggle disponibilité** one-tap (action déjà existante)

### P1
3. Nav **groupée** + liens overview → orders  
4. Menu : archive/delete + layout moins empilé  
5. Analytics : période + visualisation minimale  
6. Tables : rename/archive ; highlight sans serveur  
7. Réservations : confirmations d’actions  
8. Staff : reset PIN  
9. Loading skeletons dashboard

### P2
10. Identité visuelle shell (accent brand, densité ops)  
11. Search commandes ; export stats  
12. Print QR brandé  
13. Switcher restaurant  
14. Types d’offres avancés ou nettoyage UI

---

## 17. Fichiers concernés

```
src/app/dashboard/layout.tsx
src/app/dashboard/page.tsx
src/app/dashboard/orders/page.tsx
src/app/dashboard/reservations/page.tsx
src/app/dashboard/tables/page.tsx
src/app/dashboard/menu/page.tsx
src/app/dashboard/offers/page.tsx
src/app/dashboard/branding/page.tsx
src/app/dashboard/staff/page.tsx
src/app/dashboard/analytics/page.tsx
src/app/dashboard/qr/page.tsx
src/app/dashboard/settings/page.tsx
src/components/dashboard/*
src/app/actions/{menu,tables,reservations,offers,branding,staff,settings,briefings}.ts
src/lib/restaurant.ts
```

---

## Suite

Cible UI/UX et maquettes : **[`docs/DASHBOARD_UI_REDESIGN.md`](./DASHBOARD_UI_REDESIGN.md)**.
