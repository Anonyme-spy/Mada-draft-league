# 🏆 MDG Draft League — Saison 3

[![Live Data Status](https://img.shields.io/badge/data-live%20google%20sheets-success)](https://docs.google.com/spreadsheets/d/17-Q9kYxMa-xF2IPt7tyrMU-Bxg-Ua_yXSdg00nx4Vic/edit?gid=2033499134#gid=2033499134)
[![Next.js 15 App Router](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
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

- **Framework** : [Next.js 15](https://nextjs.org/) (App Router, Server Components, Route Handlers)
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

## 📄 Licence

Distribué sous la licence **MIT**. Voir [LICENSE](LICENSE) pour plus d'informations.

---

*Projet communautaire à but non lucratif — Pokémon © Nintendo / Game Freak / The Pokémon Company.*
