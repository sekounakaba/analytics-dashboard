# 📊 Dashboard Analytics

> Tableau de bord interactif avec visualisations temps réel (D3.js), filtres dynamiques multi-dimensionnels et exports personnalisés. Architecture GraphQL avec subscriptions WebSocket. Plus de 100K requêtes/jour.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client (Next.js SSR)                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────────┐  │
│  │ KPI Cards│  │ D3 Charts│  │ Filters  │  │  Data Table    │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └───────┬────────┘  │
│       │              │              │                 │           │
│       └──────────────┴──────┬───────┴─────────────────┘           │
│                             │                                     │
│                    ┌────────▼────────┐                            │
│                    │  Apollo Client   │                            │
│                    │  (Cache + WS)    │                            │
│                    └────────┬────────┘                            │
└─────────────────────────────┼─────────────────────────────────────┘
                              │  HTTP / WebSocket
┌─────────────────────────────┼─────────────────────────────────────┐
│                     API Layer (Next.js)                           │
│                    ┌────────▼────────┐                            │
│                    │  Apollo Server   │                            │
│                    │  GraphQL API     │                            │
│                    └────────┬────────┘                            │
│                             │                                     │
│                    ┌────────▼────────┐                            │
│                    │  Data Sources   │                            │
│                    │  (Resolvers)     │                            │
│                    └────────┬────────┘                            │
└─────────────────────────────┼─────────────────────────────────────┘
                              │
┌─────────────────────────────┼─────────────────────────────────────┐
│                        Data Layer                                 │
│         ┌───────────────────▼───────────────────┐                 │
│         │           PostgreSQL                  │                 │
│         │  ┌─────────┐ ┌──────────┐ ┌────────┐ │                 │
│         │  │ metrics │ │ events   │ │ users  │ │                 │
│         │  └─────────┘ └──────────┘ └────────┘ │                 │
│         └───────────────────────────────────────┘                 │
└─────────────────────────────────────────────────────────────────┘
```

## ✨ Fonctionnalités

- **Visualisations D3.js temps réel** — Graphiques interactifs (lignes, barres, aires) avec zoom, tooltip et animations fluides
- **Filtres multi-dimensionnels** — Filtrage par date, région, catégorie, canal avec mise à jour reactive
- **Subscriptions GraphQL WebSocket** — Mises à jour en temps réel sans polling (Apollo + graphql-ws)
- **KPI Cards animées** — Compteurs animés avec tendances, sparklines et comparaisons période
- **Tableau de données exportable** — Tri, pagination, filtres colonnes et export CSV/PDF
- **Architecture micro-services ready** — Data sources découplées, resolvers composables
- **Responsive Design** — Interface adaptative mobile/tablette/desktop avec Tailwind CSS
- **Performance optimisée** — Server-side rendering, Apollo cache, code splitting

## 🛠️ Stack Technique

| Technologie | Rôle |
|---|---|
| **Next.js 14** | Framework React avec App Router, SSR/SSG |
| **D3.js v7** | Visualisations de données interactives |
| **GraphQL** | API layer avec Apollo Server/Client |
| **Apollo Client** | Cache, subscriptions WebSocket, state management |
| **PostgreSQL** | Base de données relationnelle (pg driver) |
| **Tailwind CSS** | Styling utility-first responsive |
| **TypeScript** | Typage statique end-to-end |
| **graphql-ws** | Subscriptions temps réel WebSocket |
| **Vercel** | Déploiement et infrastructure serverless |

## 📦 Installation

```bash
# Cloner le dépôt
git clone https://github.com/sekouna-kaba/analytics-dashboard.git
cd analytics-dashboard

# Installer les dépendances
npm install

# Configurer les variables d'environnement
cp .env.example .env.local

# Lancer le serveur de développement
npm run dev
```

L'application est accessible sur [http://localhost:3000](http://localhost:3000).

## 🚀 Scripts

```bash
npm run dev       # Serveur de développement avec hot-reload
npm run build     # Build de production optimisée
npm run start     # Lancer la build de production
npm run lint      # ESLint + Prettier
npm run typecheck # Vérification TypeScript
```

## 📁 Structure du Projet

```
analytics-dashboard/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout + Apollo Provider
│   │   ├── page.tsx                # Dashboard principal
│   │   ├── globals.css             # Styles globaux + Tailwind
│   │   └── api/graphql/
│   │       └── route.ts            # Apollo Server API route
│   ├── components/
│   │   └── dashboard/
│   │       ├── KPICard.tsx         # Carte KPI animée
│   │       ├── LineChart.tsx       # Graphique D3.js ligne
│   │       ├── BarChart.tsx        # Graphique D3.js barres
│   │       ├── FilterPanel.tsx     # Panneau de filtres multi-dims
│   │       └── DataTable.tsx       # Tableau exportable
│   ├── lib/
│   │   └── graphql/
│   │       ├── client.ts           # Apollo Client setup
│   │       └── queries.ts          # Queries + Subscriptions
│   └── graphql/
│       ├── schema.ts               # Schema + Resolvers
│       └── datasources/
│           └── analytics.ts        # PostgreSQL datasource
├── public/
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── .env.example
```

## 📊 Métriques de Performance

| Métrique | Valeur |
|---|---|
| Requêtes/jour | 100K+ |
| Latence p95 | < 200ms |
| Temps de rendu initial | < 1.5s |
| Score Lighthouse | 95+ |
| Uptime | 99.9% |

## 👤 Auteur

**Sekouna KABA**
- Ingénieur Full-Stack & Data Visualization
- [Portfolio](https://sekouna-kaba.dev)

## 📄 Licence

© 2024 Sekouna KABA - [DataSphere Innovation](https://datasphereinnovation.fr). Voir le fichier [LICENSE](LICENSE) pour plus de détails.
