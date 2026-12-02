# Lokalis — Gestion locative

Application web complète pour gérer la location de chambres, studios, appartements et maisons : biens avec photos, catalogue public, locataires, baux, signature électronique des documents, suivi des loyers, demandes de location, maintenance et avis.

Interface entièrement en français. Deux rôles : **Bailleur** et **Locataire**.

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Stack technique](#stack-technique)
- [Démarrage local](#démarrage-local)
- [Variables d'environnement](#variables-denvironnement)
- [Base de données](#base-de-données)
- [Déploiement](#déploiement)
- [Limites assumées](#limites-assumées)
- [Structure du projet](#structure-du-projet)

---

## Fonctionnalités

### Côté public (sans compte)
- **Catalogue des biens** : recherche et filtres par type (chambre, studio, appartement, maison), ville et budget.
- **Fiche détaillée** : galerie photos (chambre, douche, salon…), description, loyer, charges, caution, équipements, disponibilité.
- **Avis des locataires** : notation 1–5 étoiles + commentaire.
- **Demande de location** : formulaire accessible sans compte.

### Espace bailleur
- **Tableau de bord** : revenus du mois, taux d'occupation, loyers en retard, baux actifs, demandes récentes.
- **Biens** : création, modification, téléversement de photos multiples, statut (brouillon / publié / loué).
- **Locataires** : fiches complètes (contact, pièce d'identité, profession, contact d'urgence).
- **Baux** : création, dates, loyer, jour de paiement, statut, documents associés.
- **Documents** : bail, état des lieux, règlement, pièce d'identité — avec **signature électronique** (nom + tracé manuscrit, horodatée).
- **Paiements** : génération des échéances du mois, suivi (attendu / payé / retard / partiel), méthode de paiement.
- **Demandes de location** : accepter ou refuser.
- **Maintenance** : suivi des signalements.

### Espace locataire
- Mon logement, mon loyer, la prochaine échéance.
- Documents à signer, **signature en ligne** au doigt ou à la souris.
- Historique des paiements, demandes envoyées, signalement de problèmes.

### Design
Vert profond + accent ambre sur fond crème, titres serif (Fraunces), cartes photo grand format, **mode sombre**.

---

## Stack technique

| Couche | Technologie |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4, shadcn/ui, wouter |
| API | tRPC 11 sur Hono |
| Base de données | PostgreSQL + Drizzle ORM |
| Auth | Email / mot de passe, sessions JWT (cookie httpOnly), bcrypt |
| Stockage fichiers | Upload direct navigateur via URL signée |
| Tests | Vitest |

---

## Démarrage local

Prérequis : **Node.js ≥ 20.19**, **pnpm 11**, **PostgreSQL 14+**.

```bash
# 1. Installer les dépendances
pnpm install

# 2. Configurer l'environnement
cp .env.example .env
# puis renseigner DATABASE_URL et JWT_SECRET

# 3. Appliquer les migrations
pnpm db:migrate

# 4. Lancer en développement (API + Vite en parallèle)
pnpm dev
```

L'application est servie sur `http://localhost:5173` (Vite) et l'API sur `http://localhost:3001`.

### Scripts

| Commande | Rôle |
|---|---|
| `pnpm dev` | API + frontend en mode développement |
| `pnpm build` | Build de production (SPA + serveur) |
| `pnpm start` | Démarre le serveur de production |
| `pnpm typecheck` | Vérification TypeScript |
| `pnpm test` | Suite de tests Vitest |
| `pnpm db:generate` | Génère une migration depuis `drizzle/schema.ts` |
| `pnpm db:migrate` | Applique les migrations |

---

## Variables d'environnement

Voir `.env.example`. Les variables essentielles :

| Variable | Obligatoire | Description |
|---|---|---|
| `DATABASE_URL` | oui | Chaîne de connexion PostgreSQL |
| `JWT_SECRET` | oui | Secret de signature des sessions (long, aléatoire) |
| `PORT` | non | Port d'écoute en production (défaut 3000) |
| `NODE_ENV` | non | `production` pour servir la SPA compilée |
| `SUPPORT_EMAIL` | non | Adresse de contact affichée |

> ⚠️ Ne commitez jamais votre fichier `.env`. Il est déjà exclu par `.gitignore`.

---

## Base de données

Le schéma est défini dans `drizzle/schema.ts`. Les migrations sont dans `drizzle/migrations/`.

```bash
# Après une modification du schéma
pnpm db:generate   # crée le fichier SQL de migration
pnpm db:migrate    # l'applique à la base
```

Tables principales : `users`, `properties`, `property_photos`, `tenants`, `leases`, `documents`, `payments`, `applications`, `reviews`, `maintenance_requests`.

---

## Déploiement

### Option 1 — Teamily (recommandé pour cette app)

L'application tourne dans l'environnement Teamily. Pour la rendre publique, ouvrez l'aperçu et cliquez sur **Publier** (bouton en haut de l'aperçu). Teamily provisionne alors une base de production, construit le conteneur et sert l'app sur une URL publique.

### Option 2 — Docker (auto-hébergement)

Le `Dockerfile` fourni construit l'image de production (SPA + serveur Hono).

```bash
docker build -t lokalis .
docker run -p 3000:3000 \
  -e DATABASE_URL="postgres://user:pass@host:5432/lokalis" \
  -e JWT_SECRET="votre-secret-long-et-aleatoire" \
  -e NODE_ENV=production \
  lokalis
```

Avec `docker-compose.yml` :

```bash
docker compose up -d --build
```

### Option 3 — Plateforme Node (Railway, Render, Fly.io, VPS…)

1. Connectez le dépôt GitHub.
2. Build : `pnpm install && pnpm build`
3. Start : `pnpm start`
4. Ajoutez `DATABASE_URL` et `JWT_SECRET` dans les variables d'environnement.
5. Exécutez `pnpm db:migrate` une fois au premier déploiement.

### ⚠️ GitHub Pages n'est pas adapté à cette application

GitHub Pages ne sert que des **fichiers statiques** (HTML/CSS/JS). Lokalis est une application **full-stack** : elle a besoin d'un serveur Node et d'une base PostgreSQL pour l'authentification, les biens, les baux et les paiements. Un déploiement sur GitHub Pages afficherait une page vide ou une erreur, car aucune API ne répondrait.

Le dépôt GitHub sert donc de **code source** (versionné, clonable, déployable) — pas d'hébergement. Pour l'app en ligne, utilisez l'option 1, 2 ou 3 ci-dessus.

---

## Limites assumées

Ces limites sont affichées dans l'application elle-même :

- **Aucun encaissement réel en ligne.** Les loyers sont *suivis* et marqués « payé » par le bailleur ; aucun débit n'est effectué. Un paiement réel nécessiterait un prestataire (Mobile Money, Stripe) et ses clés API.
- **Signature électronique simple** (nom + tracé manuscrit, horodatée). Elle n'a pas de valeur certifiée. Pour une valeur juridique forte, il faut un prestataire de signature qualifié.
- **Aucun email ni SMS automatique.** Les notifications entre les parties se font dans l'application.

---

## Structure du projet

```
lokalis/
├── client/                  # Frontend React
│   ├── index.html
│   └── src/
│       ├── App.tsx          # Routes
│       ├── index.css        # Design tokens (clair + sombre)
│       ├── components/      # UI partagée
│       ├── pages/           # Pages publiques, bailleur, locataire
│       └── lib/             # Utilitaires (format, upload, thème)
├── server/                  # Backend
│   ├── routers.ts           # Procédures tRPC (métier)
│   ├── db.ts                # Requêtes base de données
│   └── _core/               # SDK plateforme (auth, storage, trpc)
├── shared/                  # Types et constantes partagés
├── drizzle/                 # Schéma + migrations
├── Dockerfile
├── docker-compose.yml
└── package.json
```

---

## Licence

Projet privé — tous droits réservés.
