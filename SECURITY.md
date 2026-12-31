# Security

## Reporting

If you find a security issue in Ledgerly, contact the repository owner
privately instead of opening a public issue with exploit details.

## Secrets: the exposed `.env` incident

An earlier version of this repository contained a committed
`backend/.env` with real values (including the MongoDB connection string
and JWT secret). The file has been removed from `main` HEAD and `.env`
files are now git-ignored, **but the old values remain in Git history and
must be treated as compromised**. Deleting the file is not enough.

Required remediation, in order:

1. **Rotate the MongoDB Atlas database password** (or create a new
   least-privilege DB user and delete the old one). Update `MONGODB_URI`
   in the Vercel backend project.
2. **Rotate `JWT_SECRET`** in Vercel to a fresh 32+ character random
   value. This invalidates every existing session; users sign in again.
3. **Purge Git history** or start from a clean repository (options and
   exact commands in `docs/PRODUCTION.md`). History rewriting changes
   every commit hash and requires a force-push plus re-cloning everywhere.
4. Check Atlas access logs / Vercel logs for unfamiliar activity, and
   restrict Atlas network access as far as your hosting allows.
5. Never commit `.env` again: only `.env.example` placeholder templates
   are tracked, and `.gitignore` covers `.env*` except examples.

## How Ledgerly protects accounts

- Passwords are hashed with bcrypt (cost 12); password policy is 8–128 chars.
- Sessions are JWTs in `httpOnly`, `Secure` (production) cookies — never in
  `localStorage` or URLs. Changing/resetting a password increments a
  per-user `tokenVersion`, invalidating other sessions.
- Google sign-in uses the authorization-code flow with `state` + PKCE,
  requires a Google-verified email, and links accounts only on that basis.
- Password-reset tokens are random, stored hashed, single-use, expire in
  60 minutes, are only ever emailed (never returned by the API), and reset
  invalidates existing sessions.
- Auth endpoints are rate-limited; request bodies are size-limited and
  schema-validated; user data is always scoped to the signed-in owner.
- Security headers are set by the API (helmet) and by Netlify for the
  frontend (CSP, frame denial, nosniff, referrer/permissions policies).
