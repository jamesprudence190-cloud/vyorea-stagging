# VYOREA API — première base

API centrale construite avec NestJS, PostgreSQL et Prisma. Le site web et l'application mobile utiliseront cette API commune.

## Pré-requis
- Node.js 22 LTS
- npm
- Docker avec Docker Compose

## Démarrage local
```bash
cd backend
cp .env.example .env
docker compose up -d postgres
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
npm run start:dev
```

Modifier immédiatement les identifiants PostgreSQL et le JWT_SECRET dans .env pour tout environnement partagé. Le secret JWT doit être aléatoire et contenir au moins 32 caractères. Ne jamais committer .env.

## Routes initiales
- GET /v1/health — santé de l'API, publique
- POST /v1/auth/register — inscription client, publique
- POST /v1/auth/login — connexion, publique
- GET /v1/users/status — compte courant, Bearer JWT obligatoire

## Sécurité initiale
- Routes privées par défaut via guard JWT global.
- Chaque requête privée recharge le compte depuis PostgreSQL; un compte non actif est refusé.
- Les rôles sont conservés dans PostgreSQL : CUSTOMER, OPERATOR, ADMIN, SUPER_ADMIN.
- Validation DTO stricte; les propriétés non déclarées sont rejetées.
- Mots de passe hachés avec bcrypt, 12 tours.

## Limites connues
Cette première base ne comprend pas encore les modules compagnies, agences, gares, lignes, trajets, inventaire des sièges, réservations, paiement, billets, notifications ni back-office complet. Aucun paiement réel n'est activé. Ne pas utiliser pour traiter des données réelles avant tests, audit et déploiement sécurisé.
