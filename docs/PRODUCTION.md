# Ledgerly production guide

Production shape (chosen): **frontend on Netlify**
(`https://leafy-meerkat-603428.netlify.app`), **API on Vercel**
(`https://ledgerly-web-nine.vercel.app`), database on MongoDB Atlas.
Netlify proxies `/api/*` to the Vercel API, so browsers only use the
Netlify origin: first-party session cookie, no cross-site cookie/CORS
fragility, and Google OAuth runs through the Netlify origin too.

```
Browser ── https://leafy-meerkat-603428.netlify.app ──► Netlify (static frontend)
                    └─ /api/* (proxy, status 200) ────► Vercel (Express API) ──► MongoDB Atlas
```

## 1. Urgent: rotate exposed secrets first

`backend/.env` was previously committed to this public repository. It has
been removed from `main` HEAD (`b0053d4`) and `.gitignore` was added
(`2954798`), but the old values are still in Git history. Before/with
deploying this upgrade:

1. Rotate the **MongoDB Atlas DB password** (or replace the DB user) and
   update `MONGODB_URI` in Vercel.
2. Rotate **`JWT_SECRET`** in Vercel (32+ random chars, e.g.
   `openssl rand -hex 32`). All existing sessions are invalidated.
3. Decide on history purge (section 6).
4. Run `cd backend && npm run db:indexes` once against production
   (backfills category names, reports duplicates, builds indexes).

## 2. Netlify (frontend)

`netlify.toml` in the repo root is the source of truth and overrides the
dashboard build settings:

| Setting | Value |
|---|---|
| Base directory | `frontend` |
| Build command | `npm run build` |
| Publish directory | `dist` (relative to base) |
| Node version | `20` (`NODE_VERSION` in `netlify.toml`) |
| Env vars | **none required** (no `VITE_API_URL`; same-origin `/api`) |

Redirects, in order (first match wins):

1. `/api/*` → `https://ledgerly-web-nine.vercel.app/api/:splat`,
   status `200`, `force = true` — proxy/rewrite, so `Set-Cookie` and API
   redirect responses pass through and the URL stays on the Netlify origin.
2. `/*` → `/index.html`, status `200` — SPA fallback.

Security/cache headers are also in `netlify.toml` (CSP allowing Google
Fonts, Google avatar images and the API host; immutable caching for hashed
`/assets/*`; `no-cache` for `index.html`).

Netlify dashboard steps: link this GitHub repository to the existing
`leafy-meerkat-603428` site (or confirm it is already linked), production
branch `main`, then trigger a deploy. If the dashboard shows different
build settings, `netlify.toml` wins — but clear any stale `VITE_API_URL`
environment variable in the dashboard so the proxied same-origin API is
used.

## 3. Vercel (backend API)

Existing project `ledgerly-web`. Keep its current root/framework settings
that serve the Express API; the entry point remains `backend/server.js`
(with `backend/app.js` as the reusable Express app). Environment
variables for Production:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | rotated Atlas connection string |
| `JWT_SECRET` | rotated, 32+ chars |
| `CLIENT_URL` | `https://leafy-meerkat-603428.netlify.app` |
| `API_URL` | `https://leafy-meerkat-603428.netlify.app` (public origin via the Netlify proxy — this makes cookies `SameSite=Lax` and derives the Google redirect URI) |
| `TRUST_PROXY` | `2` (Netlify proxy + Vercel; default in production) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | from Google Cloud (section 4) |
| `GOOGLE_REDIRECT_URI` | optional; defaults to `API_URL + /api/auth/google/callback` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | optional; required for password-reset emails |
| `ADMIN_EMAILS` | optional; comma-separated admin allowlist (section 9) |

Redeploy the Vercel project after changing env vars.

## 4. Google sign-in setup

In Google Cloud Console → APIs & Services → Credentials → OAuth 2.0
Client ID (Web application), configure the consent screen, then add:

- **Authorized JavaScript origin:**
  `https://leafy-meerkat-603428.netlify.app`
- **Authorized redirect URIs:**
  - `https://leafy-meerkat-603428.netlify.app/api/auth/google/callback`
  - `http://localhost:5000/api/auth/google/callback` (local backend dev)

Put the client ID/secret in Vercel (and `backend/.env` locally). Until
then, the Google button redirects back with a friendly "not configured"
message and email sign-in keeps working.

## 5. Fallback: direct split without the proxy

If proxying ever proves unsuitable: set `VITE_API_URL=https://ledgerly-web-nine.vercel.app/api`
in Netlify (build-time) and redeploy the frontend; set backend
`API_URL=https://ledgerly-web-nine.vercel.app` (keep `CLIENT_URL` as the
Netlify origin). The API then issues `SameSite=None; Secure` cookies and
CORS allows the Netlify origin with credentials. Google's redirect URI
becomes `https://ledgerly-web-nine.vercel.app/api/auth/google/callback`.
This works but is more fragile (third-party cookie blocking), which is
why the proxy is the primary setup.

## 6. Git history purge options

The exposed `.env` and ~17.8k tracked `node_modules`/`dist` files are
still in history (and `node_modules`/`dist` are still tracked at HEAD
until removed). Choose one:

**Option A — fresh clean repository (simplest, recommended if history
doesn't matter):** create a new repo (or reset this one) from the cleaned
tree only: all source files, no `.env`, no `node_modules`, no `dist`.
Force-push as the new `main`, then reconnect Netlify/Vercel if the repo
changed.

**Option B — rewrite history with git filter-repo:**

```bash
pip install git-filter-repo   # or: brew install git-filter-repo
git clone https://github.com/tanvirGHD/ledgerly_Web.git ledgerly-clean
cd ledgerly-clean
git filter-repo --invert-paths \
  --path backend/.env \
  --path backend/node_modules --path frontend/node_modules \
  --path frontend/dist
git remote add origin https://github.com/tanvirGHD/ledgerly_Web.git
git push --force origin main
```

Then everyone re-clones; old clones must be deleted. Note: purging does
**not** un-expose the secrets — rotation (section 1) is still mandatory.
Removing tracked `node_modules`/`dist` from HEAD without history rewrite
is just `git rm -r --cached backend/node_modules frontend/node_modules frontend/dist`
plus a commit; `.gitignore` already covers them.

## 7. Deploy verification checklist

After pushing and both deploys finishing:

- [ ] `https://leafy-meerkat-603428.netlify.app` loads the new landing page
- [ ] `https://leafy-meerkat-603428.netlify.app/api/health` returns
      `{"ok":true,...}` (proves the proxy)
- [ ] Sign up with email → lands on dashboard; refresh keeps you signed in
      (cookie is first-party on the Netlify origin)
- [ ] Sign out → protected pages redirect to `/auth`
- [ ] Continue with Google → returns to `/dashboard` (after section 4)
- [ ] Add/edit/delete a transaction; filters + pagination work
- [ ] Post salary to month; budget progress updates
- [ ] Create a savings goal and add a contribution
- [ ] Reports load; CSV export downloads
- [ ] Settings: profile save, password change, JSON export
- [ ] Mobile width: bottom navigation, no horizontal scrolling
- [ ] Direct visit to `/dashboard` (SPA fallback) works
- [ ] Old sessions from before the upgrade are rejected (fresh sign-in)

## 8. Scaling honestly (many users, server must stay up)

The API is stateless (sessions are signed cookies; no in-memory session
state), uses a cached Mongoose connection with a small per-instance pool,
indexes for every query pattern, aggregation pipelines and pagination —
no endpoint loads a whole collection into memory. Responses are
compressed; static assets are cached immutably on Netlify; authenticated
API responses are `private, no-store`. If MongoDB is unreachable, the API
returns a clear `503` and the frontend still loads with a retry state.
`/api/health` (liveness) and `/api/health/ready` (database) support
uptime monitoring. Request logs are structured JSON without bodies,
cookies or secrets. Optional error tracking: set `SENTRY_DSN` and install
`@sentry/node` in `backend/` — unset, it is a no-op.

Known limits and upgrade path:

- **Rate limiting** uses an in-memory store per serverless instance, so
  limits are approximate across instances. For strict global limits, move
  to a shared store (Upstash Redis + `rate-limit-redis`).
- **Netlify/Vercel free tiers** have bandwidth, build-minute and function
  invocation/duration limits; a popular launch can hit them. Watch usage
  dashboards and upgrade the plan that saturates first.
- **MongoDB Atlas free tier (M0)** has storage/connection/throughput
  caps and no automated backups. Before real public launch: move to at
  least M10 (or a paid shared tier), enable continuous backups, and set
  alerts on connections, CPU and storage.
- Add an **uptime monitor** (e.g. UptimeRobot/Better Stack) on
  `/api/health` via the Netlify URL, plus Atlas/Vercel/Netlify alerts.
- Use a **custom domain** with HTTPS on Netlify (and update `CLIENT_URL`,
  `API_URL`, Google origins/redirect URIs and this guide when you do).
- Local smoke check (no production traffic):
  `node backend/scripts/smoke.js http://localhost:5000 200 20`.

## 9. Admin dashboard

The owner can view platform stats (users, transactions, system status) at
`/admin` on the frontend, backed by `GET /api/admin/*` on the API.

Setup:

1. In Vercel (backend project) → Settings → Environment Variables, add
   `ADMIN_EMAILS` with the owner's sign-in email. Multiple admins are
   comma-separated, e.g. `you@example.com,partner@example.com`
   (case-insensitive, spaces are fine).
2. Redeploy the Vercel project so the API picks up the new variable.
3. Sign in to Ledgerly with that email, then visit `/admin`. The admin
   link appears automatically because `/api/auth/me` returns
   `isAdmin: true` for allowlisted users.

Security notes:

- Access is enforced **server-side on every admin route**: unauthenticated
  requests get `401`, signed-in non-admins get `403`. Hiding the frontend
  link is only cosmetic; the API check is the real gate. A database user
  with `role: "admin"` is also accepted as an alternative to the allowlist.
- Admins can see every user's name/email and recent transactions, so only
  add people you fully trust. Password hashes, tokens and Google IDs are
  never returned by the admin API.
- To revoke access, remove the email from `ADMIN_EMAILS` in Vercel and
  redeploy (or set the user's role back to `user` in the database).
- `ADMIN_EMAILS` is not a secret like a password, but treat the list as
  private operational information and never commit real addresses to code.
