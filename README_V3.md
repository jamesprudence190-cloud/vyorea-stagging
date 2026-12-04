# VYOREA — Backend V3 : sécurité intégrée

Cette livraison applique la sécurité au backend V2 existant, sans remplacer son schéma Prisma ni son service d'authentification.

## Sécurité intégrée
- Guard JWT global : toutes les routes sont privées par défaut.
- Exceptions publiques limitées aux routes explicitement décorées `@Public()` (inscription, connexion et santé).
- Chaque requête privée vérifie le JWT puis recharge l'utilisateur dans PostgreSQL.
- Le rôle et le statut sont lus depuis PostgreSQL, pas depuis les claims du jeton. Une désactivation ou un changement de rôle prend effet immédiatement.
- Guard de rôles global utilisant l'enum Prisma existant : `CUSTOMER`, `OPERATOR`, `ADMIN`, `SUPER_ADMIN`.
- `ValidationPipe` global : `whitelist`, `forbidNonWhitelisted`, `transform`.
- Hachage bcrypt (12 rounds) déjà utilisé par V2 et conservé.

## Installation et validation
Prérequis : Node.js 20+, npm, Docker avec Compose.

1. Copier `.env.example` vers `.env` et définir un `JWT_SECRET` aléatoire d'au moins 32 caractères.
2. Démarrer PostgreSQL : `docker compose up -d postgres`.
3. Installer : `npm install`.
4. Générer Prisma : `npx prisma generate`.
5. Valider le schéma : `npx prisma validate`.
6. Appliquer les migrations : `npx prisma migrate deploy`.
7. Compiler : `npm run build`.
8. Démarrer : `npm run start:dev`.

## Tests d'acceptation obligatoires
- `GET /v1/health` sans jeton : 200.
- `GET /v1/users/status` sans jeton : 401.
- Inscription puis connexion : un `accessToken` est retourné.
- `GET /v1/users/status` avec le jeton : 200.
- Jeton altéré ou expiré : 401.
- Compte désactivé dans PostgreSQL avec un ancien jeton : 401.
- Route décorée `@Roles(UserRole.ADMIN)` : un CUSTOMER reçoit 403; un ADMIN actif est autorisé.
- Envoyer une propriété non déclarée dans un DTO : 400.

Le niveau 3 n'est déclaré terminé qu'après compilation et réussite de ces tests dans un environnement Node.js/PostgreSQL. La simple présence des fichiers ne prouve pas leur exécution.
