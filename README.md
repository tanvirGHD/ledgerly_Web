# Ledgerly — personal finance, salary, budgets & savings goals

Ledgerly is a full-stack personal-finance web app: salary history with
one-tap monthly posting, income/expense transactions, monthly budgets,
savings goals with contributions, reports, CSV/JSON export, and account
deletion. Sign-in is email + password or Google, with sessions in
httpOnly cookies.

- **Frontend:** React + Vite + Tailwind (`frontend/`), deployed on Netlify
- **Backend:** Express + Mongoose (`backend/`), deployed on Vercel
- **Database:** MongoDB (Atlas)
- **Production shape:** the Netlify site proxies `/api/*` to the Vercel API
  (see `netlify.toml`), so the browser only ever talks to the Netlify origin
  and the session cookie stays first-party.

## Quick start (local)

Requirements: Node.js 20+ and a MongoDB database (Atlas or local).

```bash
# Backend
cd backend
npm install
cp .env.example .env   # fill in MONGODB_URI and a 32+ character JWT_SECRET
npm run dev            # http://localhost:5000

# Frontend (second terminal)
cd frontend
npm install
npm run dev            # http://localhost:5173, proxies /api to :5000
```

Create database indexes once per environment (also backfills legacy
category names and reports duplicates instead of deleting anything):

```bash
cd backend && npm run db:indexes
```

## Tests & build

```bash
cd backend && npm test     # node --test: config, OAuth/PKCE, validation, API safety
cd frontend && npm run build
```

## Configuration

Backend environment variables are documented in `backend/.env.example`.
Production fails fast if `MONGODB_URI`, a 32+ character `JWT_SECRET`,
`CLIENT_URL` or `API_URL` are missing. Google sign-in
(`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`) and password-reset email
(`SMTP_*`) are optional but must be configured as complete sets.

The frontend needs no environment variables in the proxied production
setup (it calls same-origin `/api`). For a direct split deployment without
the proxy, set `VITE_API_URL=https://<api-host>/api` at build time — see
`frontend/.env.example` and `docs/PRODUCTION.md`.

## Deployment

See **`docs/PRODUCTION.md`** for the exact Netlify + Vercel settings,
Google OAuth redirect URIs, environment variables, and a verification
checklist. See **`SECURITY.md`** for secret handling — in particular, the
previously exposed `.env` values must be rotated; removing the file from
the repository does not un-expose them.

## Project structure

```
frontend/   React app (pages, components, auth context, API client)
backend/    Express API (app.js + server.js, routes, models, lib, tests)
netlify.toml  Netlify build, /api proxy, SPA fallback, headers
docs/       Production deployment & operations guide
```
