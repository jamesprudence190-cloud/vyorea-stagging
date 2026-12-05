# VYOREA — Backend V3 corrigé

Ce dossier `backend/` est destiné à être placé à la racine du dépôt frontend VYOREA, sans remplacer `index.html`.

## Contenu
- API NestJS + PostgreSQL + Prisma (base V2)
- Authentification JWT Bearer et guards globaux (V3)
- Vérification du statut et du rôle de l’utilisateur depuis PostgreSQL à chaque requête privée
- Rôles existants : CUSTOMER, OPERATOR, ADMIN, SUPER_ADMIN
- Validation globale des DTO et rejet des propriétés inconnues

## Installation (dans le dossier backend)
1. Copier `.env.example` vers `.env` et renseigner les variables.
2. Utiliser un `JWT_SECRET` aléatoire d’au moins 32 caractères. Ne jamais publier `.env`.
3. `docker compose up -d postgres`
4. `npm install`
5. `npx prisma generate`
6. `npx prisma validate`
7. `npx prisma migrate deploy`
8. `npm run build`
9. `npm run start:dev`

## Routes de base
- `POST /v1/auth/register` — publique
- `POST /v1/auth/login` — publique
- `GET /v1/health` — publique (liveness seulement)
- `GET /v1/users/status` — privée, exige un Bearer token

## Important
Cette archive contient le code intégré, mais elle n’est pas une preuve de compilation ni de tests exécutés dans votre environnement. Avant toute mise en production, il faut installer les dépendances, compiler, exécuter les tests d’acceptation, auditer les routes et configurer les secrets et protections opérationnelles. Ne pas y mettre de vraies données de voyageurs avant validation.
