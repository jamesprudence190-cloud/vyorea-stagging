# Déploiement de l’API VYOREA

Cette procédure prépare un serveur Linux disposant de Docker Engine et du plugin Docker Compose. Elle ne crée pas automatiquement un serveur chez un hébergeur : il faut d’abord disposer d’une machine ou d’un service compatible Docker.

## Architecture

- API NestJS dans le conteneur `api`.
- PostgreSQL 16 dans un conteneur privé avec volume persistant.
- Les migrations Prisma sont exécutées au démarrage par `backend/Dockerfile`.
- L’API écoute sur `127.0.0.1:3000` côté hôte. Un reverse proxy HTTPS (Caddy, Nginx ou équivalent) doit publier le domaine et transférer les requêtes vers ce port.
- PostgreSQL n’expose aucun port public.

## 1. Préparer les secrets sur le serveur

Depuis la racine du dépôt :

```bash
cp .env.production.example .env.production
openssl rand -hex 32
openssl rand -base64 48
```

Remplacer les valeurs de `POSTGRES_PASSWORD`, `JWT_SECRET` et `PAYMENT_WEBHOOK_SECRET` par des secrets distincts générés sur le serveur. Utiliser un mot de passe PostgreSQL hexadécimal pour éviter les caractères qui compliquent une URL de connexion.

Remplacer `https://YOUR-WEB-DOMAIN` par l’origine exacte du site web VYOREA. Les applications mobiles natives n’ont normalement pas besoin d’être ajoutées à CORS. Ne jamais publier ni committer `.env.production`.

Protéger le fichier :

```bash
chmod 600 .env.production
```

## 2. Démarrer l’API et la base

Depuis la racine du dépôt :

```bash
docker compose --env-file .env.production -f compose.production.yml up -d --build
docker compose --env-file .env.production -f compose.production.yml ps
docker compose --env-file .env.production -f compose.production.yml logs --tail=100 api
```

Le conteneur API attend que PostgreSQL soit prêt. Il lance ensuite `prisma migrate deploy` avant de démarrer NestJS.

## 3. Vérifier le service

Sur le serveur :

```bash
curl --fail http://127.0.0.1:3000/v1/health
```

La réponse attendue contient `"status":"ok"`. Vérifier également le statut `healthy` des conteneurs avec `docker compose ... ps`.

## 4. HTTPS et URL publique

Configurer un reverse proxy TLS sur le domaine API, par exemple `api.votre-domaine.tld`, et transférer vers `http://127.0.0.1:3000`. Ne pas exposer directement le port PostgreSQL ni le port API sans HTTPS sur Internet.

Après activation du domaine, configurer l’URL complète `https://api.votre-domaine.tld` dans la variable de configuration mobile `EXPO_PUBLIC_API_URL` et dans les éventuels clients web.

## 5. Exploitation

- Sauvegarder PostgreSQL quotidiennement et tester régulièrement la restauration.
- Conserver les secrets hors Git et les renouveler en cas d’exposition.
- Surveiller les journaux et l’espace disque.
- Ne pas utiliser `prisma db push` en production : les changements de schéma doivent passer par des migrations versionnées.
- Les paiements par carte et mobile money ne sont pas activés par cette configuration. Les clés et contrats marchands ne doivent être ajoutés qu’après intégration et tests avec chaque fournisseur.
- Avant d’ouvrir au public : tester inscription, connexion, recherche, réservation, confirmation en caisse et validation QR avec des comptes et trajets de test.

## Retour arrière

Ne pas supprimer le volume `vyorea_postgres_data`. Avant toute mise à jour de schéma, faire une sauvegarde PostgreSQL. Le retour à une ancienne image applicative ne garantit pas la compatibilité avec une migration déjà appliquée.
