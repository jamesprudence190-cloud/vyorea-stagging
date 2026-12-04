# VYOREA — V3 sécurité intégrée au backend V2

Cette version adapte la sécurité au code V2 réellement livré.

## Adaptations importantes
- V2 utilise `JwtModule` et signe les jetons avec `sub`, `email`, `role`. Il ne déclare pas de stratégie Passport `jwt`. Le guard V3 vérifie donc directement le Bearer JWT avec le `JwtService` déjà configuré. Aucun Passport n'est ajouté.
- Les rôles sont ceux du schéma Prisma V2 : `CUSTOMER`, `OPERATOR`, `ADMIN`, `SUPER_ADMIN`. Ne pas utiliser `owner` à ce stade : le rôle professionnel détaillé sera conçu au niveau 4 avec le modèle de compagnie.
- `ValidationPipe` avec `whitelist`, `forbidNonWhitelisted` et `transform` est déjà actif dans `src/main.ts`; il est conservé sans duplication.
- Le service d'authentification V2 utilise déjà bcrypt avec 12 tours. Le hachage existant est conservé; aucun service concurrent n'est ajouté.

## Protections ajoutées
- `JwtAuthGuard` global : toutes les routes exigent un Bearer JWT valide sauf celles marquées `@Public()`.
- `RolesGuard` global : applique `@Roles(UserRole.ADMIN, ...)` lorsqu'une route déclare des rôles.
- `@CurrentUser()` : expose l'utilisateur issu du JWT vérifié.
- `@Public()` sur les routes d'inscription/connexion et de santé.

## À faire avant mise en production
1. Installer les dépendances V2 selon son README et configurer `.env`.
2. Générer Prisma : `npm run prisma:generate`.
3. Vérifier : `npx prisma validate`.
4. Compiler : `npm run build`.
5. Tester sans jeton : `GET /v1/users/status` doit répondre 401.
6. Tester sans jeton : `GET /v1/health` doit répondre 200.
7. Tester l'inscription et la connexion; utiliser le jeton reçu pour `GET /v1/users/status` (attendu 200).
8. Tester un jeton expiré ou altéré (attendu 401).

Le niveau 3 ne sera déclaré terminé qu'après ces tests sur un environnement exécuté. Cette archive est une intégration de code, pas une preuve de déploiement.
