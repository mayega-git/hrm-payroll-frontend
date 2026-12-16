# HRM Frontend

Application Next.js 16 autonome pour le portail RH (**HR Core**).

## Prérequis

- Node.js 22+
- Redis (sessions serveur `iron-session` + `ioredis`)
- Accès au noyau KSM (`KSM_BASE_URL`, `KSM_CLIENT_ID`, `KSM_API_KEY`)

## Commandes

Depuis la racine du dépôt :
- `npm run dev:hrm` : démarrer en développement (port 3000)
- `npm run build:hrm` : build de production

Ou directement dans `apps/hrm/` :
- `npm run dev` / `npm run build` / `npm run typecheck` / `npm run lint`
