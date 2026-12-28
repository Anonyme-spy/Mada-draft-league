# 🏆 MDG Draft League — Saison 3

[![Live Data Status](https://img.shields.io/badge/data-live%20google%20sheets-success)](https://docs.google.com/spreadsheets/d/17-Q9kYxMa-xF2IPt7tyrMU-Bxg-Ua_yXSdg00nx4Vic/edit?gid=2033499134#gid=2033499134)
[![Next.js 16 App Router](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Plateforme web officielle de la **MDG Draft League (Madagascar) — Saison 3**. Un site web moderne, mobile-first et en temps réel pour suivre le classement, les matchs, les effectifs des 14 franchises, les statistiques Pokémon, la Free Agency et le règlement officiel.

---

## 🌟 Fonctionnalités

- **Classement en direct** : Recalculé automatiquement semaine par semaine à partir des résultats officiels, avec historique complet et tiebreakers détaillés (victoires, points, différentiel, confrontation directe, Strength of Schedule).
- **Calendrier & Matchs** : Affiches de chaque semaine, scores, statuts, et détails individuels des performances Pokémon (K/D).
- **Profils des 14 Coachs** : Effectifs complets avec sprites animés Pokémon Showdown, coût en points (budget 100 pts), identification du **Méga Capitaine**, historique des transactions et calendrier individuel.
- **Course au MVP & Base Pokémon** : Tous les Pokémon draftés filtrables par type avec leurs statistiques de combats et classement des meilleurs scoreurs.
- **Récapitulatif de la Draft** : Choix par round et par coach, Free Agency et échanges jusqu'à la fin de la Semaine 3.
- **Règlement Officiel (Saison 3)** : Résumé complet et structuré du règlement officiel (Pokémon Champions, VGC Doubles Reg M-C, BO3, niveau 50, Closed Team Sheets, structure des playoffs et règles de forfaits/extensions).
- **Indicateur de Source en Direct** : Connexion temps réel au Google Sheet officiel avec indicateur dynamique dans le pied de page (*Données en direct* ou *Mode secours*).

---

## 🛠️ Stack Technique

- **Framework** : [Next.js 16](https://nextjs.org/) (App Router, Server Components, Route Handlers)
- **Styling** : [Tailwind CSS v4](https://tailwindcss.com/) avec design tokens personnalisés (Palette violette/bordeaux inspirée du blason officiel de la Saison 3)
- **Icônes** : [Lucide React](https://lucide.dev/)
- **Gestion des Données** : Ingrédients synchronisés depuis l'API Google Sheets v4 (avec export xlsx public clé en main et fixture locale de secours)
- **Tests** : [Vitest](https://vitest.dev/) pour les tests unitaires et de parsing
- **Hébergement** : Optimisé pour [Vercel](https://vercel.com/)

---

## 🚀 Installation & Développement Local

1. **Cloner le dépôt** :
   ```bash
   git clone https://github.com/Anonyme-spy/Mada-draft-league.git
   cd "Mada draft league"
   ```

2. **Installer les dépendances** :
   ```bash
   npm install
   ```

3. **Lancer le serveur de développement** :
   ```bash
   npm run dev
   ```
   Ouvrir [http://localhost:3000](http://localhost:3000) dans votre navigateur.

4. **Lancer les tests et la vérification des types** :
   ```bash
   npm run typecheck
   npx vitest run
   npm run build
   ```

---

## 🔐 Comptes, Pronostics & Administration (Phase 2)

L'authentification est **exclusivement sociale** : **Discord (recommandé)** et **Google**. La connexion et la création de compte se font depuis `/connexion` ; `/inscription` redirige vers `/connexion`.

### Variables d'environnement

Ajoutez ces variables dans `.env` (local) et dans Vercel (preview + production). Ne commitez jamais de vraie valeur.

| Variable | Rôle |
|---|---|
| `NEON_AUTH_BASE_URL` | Base URL de l'instance Neon Auth |
| `NEON_AUTH_COOKIE_SECRET` | Secret de signature des cookies (≥ 32 caractères ; générer avec `openssl rand -base64 32`) |
| `ADMIN_EMAILS` | Emails administrateurs séparés par des virgules (insensible à la casse) |
| `DATABASE_URL` | Chaîne de connexion Postgres runtime |
| `DATABASE_URL_UNPOOLED` | Chaîne de connexion directe pour les migrations (fallback : `DATABASE_URL`) |
| `DRAFTBOT_WEBHOOK_SECRET` | Secret privé du webhook signé Fandry DraftBot (`X-DraftBot-Signature`, HMAC-SHA256) sur `POST /api/revalidate` |
| `REVALIDATE_SECRET` | Secret du webhook `POST /api/revalidate` (déclenchement manuel par `Authorization: Bearer`) |
| `CRON_SECRET` | Secret utilisé par Vercel Schedules pour la relecture de secours horaire (`0 * * * *`, heure d'Antananarivo) |

### Commandes

```bash
npm run db:migrate       # applique migrations/001_phase2.sql (tables + index)
npm run openrouter:check # smoke test OpenRouter (optionnel)
npm run typecheck
npm test
npm run build
```

### Configuration OAuth (Neon)

1. Désactivez la connexion email/mot de passe sur chaque branche (`preview`, `production`) :
   ```bash
   neon neon-auth config email-password update --branch <branch> --enabled false
   ```
2. Créez une application dans le [Discord Developer Portal](https://discord.com/developers/applications) et ajoutez l'URI de redirection : `$NEON_AUTH_BASE_URL/callback/discord`.
3. Créez un client OAuth Google et ajoutez l'URI de redirection : `$NEON_AUTH_BASE_URL/callback/google`.
   En **production**, utilisez vos propres identifiants Google OAuth : la clé partagée est réservée au développement.
4. Enregistrez les identifiants dans Neon (jamais dans les variables d'env de l'app ni dans le dépôt) :
   ```bash
   neon neon-auth oauth-provider add \
     --provider-id discord \
     --oauth-client-id <CLIENT_ID> \
     --oauth-client-secret-file <PATH_TO_SECRET_FILE>
   neon neon-auth oauth-provider add \
     --provider-id google \
     --oauth-client-id <GOOGLE_CLIENT_ID> \
     --oauth-client-secret-file <PATH_TO_GOOGLE_SECRET_FILE>
   ```
   (ou `--oauth-client-secret <CLIENT_SECRET>`).
5. Ajoutez les origines de confiance :
   ```bash
   neon neon-auth domain add http://localhost:3000
   neon neon-auth domain add https://<votre-domaine-vercel>
   ```
6. Vérifiez la configuration :
   ```bash
   neon neon-auth config email-password get
   neon neon-auth oauth-provider list
   ```

### Webhook de revalidation & actualisation automatique

Le bouton « Rafraîchir les données » de `/admin` récupère immédiatement le Google Sheet sans secret côté navigateur. Pour un déclenchement externe par la personne qui met à jour le Sheet :

```bash
curl -X POST https://<votre-app>/api/revalidate \
  -H "Authorization: Bearer $REVALIDATE_SECRET"
```

Le webhook invalide les caches puis force une lecture fraîche du Google Sheet ; la réponse JSON contient `source` et `updatedAt`.

Exemple Google Apps Script (déclencheur sur modification du Sheet ou fonction manuelle) :

```javascript
function refreshLeagueData() {
  UrlFetchApp.fetch("https://<votre-app>/api/revalidate", {
    method: "post",
    headers: { Authorization: "Bearer " + ScriptProperties.getProperty("REVALIDATE_SECRET") },
    muteHttpExceptions: true,
  });
}
```

L'actualisation de secours est planifiée **toutes les heures (`0 * * * *`, Indian/Antananarivo)** dans `vercel.json` via Vercel Schedules pour capter les saisies manuelles non signalées par le bot. Elle appelle `POST /api/revalidate` avec `CRON_SECRET`. Le bot Fandry DraftBot appelle le même endpoint avec `X-DraftBot-Timestamp` et `X-DraftBot-Signature` (HMAC-SHA256 sur le corps brut avec `DRAFTBOT_WEBHOOK_SECRET`) ; la réponse `200` part immédiatement et la relecture s'exécute ensuite en arrière-plan via `after()`.

---

## 📄 Licence

Distribué sous la licence **MIT**. Voir [LICENSE](LICENSE) pour plus d'informations.

---

*Projet communautaire à but non lucratif — Pokémon © Nintendo / Game Freak / The Pokémon Company.*
