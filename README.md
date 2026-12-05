# Aubaine Ciné+

Application web de découverte de films et séries : catalogue, « où regarder légalement », TV en direct, watchlist, fiches hors ligne, téléchargements d'œuvres libres et parrainage.
Fonctionne sur **mobile, tablette, ordinateur et téléviseur** (mode TV 10-foot + navigation à la télécommande), sans publicité ni traqueur tiers.

> ⚠️ **Aubaine Ciné+ n'héberge aucune vidéo.** Le catalogue et les disponibilités renvoient vers les plateformes et diffuseurs officiels. Aucun flux sous droits n'est diffusé, réhébergé ou téléchargé.

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Stack technique](#stack-technique)
- [Démarrage rapide](#démarrage-rapide)
- [Variables d'environnement](#variables-denvironnement)
- [Scripts](#scripts)
- [Structure du projet](#structure-du-projet)
- [API](#api)
- [Multi-appareils et mode TV](#multi-appareils-et-mode-tv)
- [Téléchargements légaux et hors ligne](#téléchargements-légaux-et-hors-ligne)
- [Mise en production](#mise-en-production)
- [Cadre légal](#cadre-légal)

---

## Fonctionnalités

- **Catalogue** films & séries avec recherche, filtres par genre/type, tri et pagination.
- **Où regarder** : liens directs vers les plateformes légales (abonnement, location, achat, gratuit).
- **TV en direct** : 24 chaînes françaises et internationales (France Télévisions, Arte, TF1, M6, Canal+, BFMTV, France 24, TV5MONDE…), chacune ouverte sur le lecteur officiel du diffuseur, avec favoris locaux.
- **Sport gratuit** : annuaire de sources officielles france.tv Sport et Eurovision Sport, avec accès au programme et indication des comptes requis, publicités externes possibles et restrictions géographiques. Ce n'est pas un flux ni un calendrier temps réel ; tous les matchs ne sont pas disponibles gratuitement.
- **Téléchargements** : 15 œuvres du domaine public ou sous licence Creative Commons (Internet Archive, Blender Foundation), liens vers les pages officielles de téléchargement.
- **Fiches hors ligne** : conserve une fiche et son artwork sur l'appareil (Cache API + localStorage) pour la consulter sans réseau.
- **Ma liste** : watchlist, statut (à voir / en cours / terminé / abandonné), progression, notes.
- **Parrainage** : code personnel `AC-XXXXX`, page d'invitation `/i/:code`, réclamation pour les invités déjà présents, classement.
- **Profil** : pseudo, langue FR/EN, thème clair/sombre, mode TV, export JSON ou CSV, réinitialisation.
- **Sans publicité** : aucun script publicitaire, aucun traqueur tiers, aucune revente de données.
- **PWA installable** : manifeste, service worker, mode plein écran, coque hors ligne.
- **Accessibilité** : navigation clavier, focus visibles, contrastes, `prefers-reduced-motion`.

## Stack technique

| Couche | Choix |
| --- | --- |
| Frontend | React 19 + TypeScript + Vite 7, CSS maison (aucun framework UI) |
| Routage | React Router 7 |
| Backend | Node.js 24, `node:http` + `node:sqlite` (zéro dépendance serveur) |
| Base | SQLite locale (`data/aubaine.db`) |
| Données | Catalogue de démonstration intégré (~34 titres), adaptateur TMDB optionnel |
| PWA | `manifest.webmanifest` + `sw.js` |

## Démarrage rapide

Prérequis : **Node.js 24+** (nécessaire pour `node:sqlite`).

```bash
npm install
cp .env.example .env      # facultatif : sans clé TMDB, le catalogue démo est utilisé
npm run dev               # API (8787) + Vite (5173) en parallèle
```

Ouvrir <http://localhost:5173>.

En production locale :

```bash
npm run build
npm start                 # sert dist/ + l'API sur http://localhost:8787
```

## Variables d'environnement

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `PORT` | `8787` | Port du serveur HTTP (API + fichiers statiques). |
| `TMDB_API_KEY` | vide | Clé TMDB ; sans elle, catalogue de démonstration. |
| `TMDB_LANG` | `fr-FR` | Langue des métadonnées TMDB. |
| `TMDB_REGION` | `FR` | Région pour les disponibilités et la TV. |
| `ADMIN_TOKEN` | `change-me` | Jeton `x-admin-token` pour `/api/admin/stats`. **À changer en production.** |
| `DB_PATH` | `./data/aubaine.db` | Emplacement de la base SQLite. |

## Scripts

| Commande | Description |
| --- | --- |
| `npm run dev` | API en watch + serveur Vite avec proxy `/api`. |
| `npm run dev:api` | API seule. |
| `npm run dev:web` | Frontend seul (proxy vers 8787). |
| `npm run build` | Vérification TypeScript + build `dist/`. |
| `npm start` | Serveur de production (API + `dist/`). |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run shots` | Captures de contrôle mobile/tablette/desktop/TV (nécessite Edge ou Chrome). |
| `npm run check` | Vérifications fonctionnelles : hors ligne, favoris TV, invitation, export CSV. |

> Les scripts de contrôle utilisent `puppeteer-core` et le Microsoft Edge installé sur la machine. Adaptez le chemin `EDGE` dans `scripts/shots.mjs` si besoin.

## Structure du projet

```
server/
  index.mjs      routes HTTP, agrégation catalogue, fichiers statiques + fallback SPA
  db.mjs         schéma SQLite, utilisateurs, bibliothèque, événements, parrainage
  catalog.mjs    catalogue de démonstration + liens fournisseurs légaux
  tmdb.mjs       adaptateur TMDB (affiches, bandes-annonces, disponibilités)
  channels.mjs   24 chaînes TV en direct (liens officiels)
  downloads.mjs  15 œuvres libres (domaine public / Creative Commons)
src/
  state/AppContext.tsx   session invitée, bibliothèque optimiste, i18n, thème, mode TV
  pages/                 Home, Explore, Channels, Downloads, TitlePage, Library, Profile, Invite, Admin
  components/            Layout, cartes, affiches, navigation, icônes
  lib/                   api, i18n, offline, tv (navigation D-pad), install (PWA)
  styles.css             design tokens + responsive 390 / 640 / 900 / 1200 px + mode TV
public/                  manifeste, service worker, icônes
scripts/                 dev, captures et vérifications
```

## API

Toutes les réponses sont en JSON (sauf export CSV et fichiers statiques).

| Méthode | Route | Description |
| --- | --- | --- |
| `GET` | `/api/health` | État du serveur, version, source de données. |
| `GET` | `/api/meta` | Genres, catégories de chaînes, compteurs, licences. |
| `GET` | `/api/home` | Tendances, films, séries, nouveautés, chaînes. |
| `GET` | `/api/catalog?q=&type=&genre=&sort=&page=` | Catalogue paginé. |
| `GET` | `/api/title/:id` | Fiche détaillée + fournisseurs. |
| `GET` | `/api/titles?ids=` | Plusieurs fiches par identifiant. |
| `GET` | `/api/channels?q=&category=` | Chaînes TV en direct. |
| `GET` | `/api/sports` | Sources sportives gratuites officielles (annuaire éditorial, pas de statut live). |
| `GET` | `/api/downloads?q=&license=` | Œuvres librement téléchargeables. |
| `GET` | `/api/leaderboard` | Classement des parrains. |
| `GET` | `/api/invite/:code` | Validité d'un code de parrainage. |
| `POST` | `/api/session` | Crée (ou reprend) une session invitée. |
| `GET` | `/api/me` | Profil, statistiques, badges, bibliothèque. |
| `PATCH` | `/api/me` | Pseudo, langue, thème. |
| `POST` | `/api/me/claim` | Rattache un invité à un code de parrainage. |
| `PUT` | `/api/me/library/:id` | Ajoute / met à jour une entrée. |
| `DELETE` | `/api/me/library/:id` | Retire une entrée. |
| `GET` | `/api/me/export?format=json\|csv` | Export des données. |
| `POST` | `/api/events` | Événements d'usage (sans données personnelles). |
| `GET` | `/api/admin/stats` | Statistiques agrégées (`x-admin-token`). |

Authentification : jeton de session `Authorization: Bearer <token>` (stocké côté client dans `ac_token`).

## Multi-appareils et mode TV

- **Mobile** : navigation basse à 6 onglets, cibles tactiles ≥ 40 px, bannière d'installation PWA.
- **Tablette** : grilles 2 colonnes, affiches agrandies, marges adaptées.
- **Desktop** : navigation haute, grilles 4–5 colonnes, contenu centré (max 1280 px).
- **TV / box** : mode TV activable dans le profil (ou détecté automatiquement via l'User-Agent Smart TV). Interface 10-foot (1920×1080), typographie agrandie, navigation spatiale aux flèches, validation OK/Entrée, retour via Retour/Échap.

Le mode TV est mémorisé dans `localStorage` (`ac_tv_mode`) et s'applique à toute l'application (accueil, direct, fiches, listes).

## Téléchargements légaux et hors ligne

Deux mécanismes distincts :

1. **Téléchargement d'œuvres libres** — la page `/telechargements` liste uniquement des films du domaine public ou sous licence Creative Commons. Les boutons ouvrent la page officielle de l'ayant droit (Internet Archive, Blender Foundation) où le fichier est téléchargeable dans le format choisi.
2. **Fiches hors ligne** — le bouton « Hors ligne » d'une fiche stocke localement le titre, l'année, le type et l'artwork (Cache API). La sélection est consultable sans réseau depuis la page Téléchargements, avec l'espace utilisé et un bouton d'effacement.

Les plateformes par abonnement (Netflix, Prime Video, Canal+, Disney+, Apple TV) proposent leurs propres téléchargements dans leurs applications ; l'application se contente de le rappeler et de renvoyer vers elles.

## Mise en production

```bash
npm ci
npm run build
ADMIN_TOKEN="un-jeton-long-et-aleatoire" PORT=8787 npm start
```

- Placez un reverse proxy (Caddy, nginx, Traefik) devant le serveur pour TLS et la compression.
- Sauvegardez le fichier SQLite (`data/aubaine.db`) ; c'est l'unique état persistant.
- Sans `TMDB_API_KEY`, l'application reste pleinement fonctionnelle en mode démonstration.
- Le service worker met en cache la coque et les assets ; incrémentez `VERSION` dans `public/sw.js` après un changement majeur.

## Cadre légal

Aubaine Ciné+ est un outil de **découverte** :

- aucune œuvre protégée n'est stockée, transcodée, diffusée ou mise à disposition ;
- les liens « regarder » pointent vers les plateformes titulaires des droits ;
- les chaînes TV renvoient vers les lecteurs officiels des diffuseurs (certaines exigent un abonnement) ;
- les sources sportives renvoient vers leurs propres plateformes ; Eurovision Sport nécessite un compte gratuit après aperçu, peut afficher des publicités et appliquer un géoblocage. L'absence de publicité concerne Aubaine Ciné+, pas les sites externes ;
- seules des œuvres du domaine public ou sous licence Creative Commons sont proposées au téléchargement.

Les métadonnées peuvent provenir de TMDB ; ce produit utilise l'API TMDB mais n'est ni approuvé ni certifié par TMDB.
