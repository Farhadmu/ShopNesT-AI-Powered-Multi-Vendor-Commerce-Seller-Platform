# ShopNest — Next.js + PostgreSQL (Prisma) + better-auth

This is the re-platformed version of ShopNest:

| Layer     | Before                          | Now                                              |
|-----------|----------------------------------|---------------------------------------------------|
| Frontend  | Vite + React Router              | **Next.js 15 (App Router)**                        |
| Database  | MongoDB (Mongoose)               | **PostgreSQL (Prisma ORM)**                        |
| Auth      | Custom JWT cookie                | **better-auth** (email/password + optional Google) |
| Backend   | Express                          | Express (unchanged framework, swapped DB/auth)     |

The business logic, routes, and page structure were carried over 1:1 from the
original SRS-driven build — only the data layer and auth layer changed.

## Project structure

```
shopnest/
  backend/     Express API — Prisma/PostgreSQL + better-auth, mounted at /api
  frontend/    Next.js App Router client, calls the backend over HTTP
```

## 1. Backend setup

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set DATABASE_URL to your Postgres instance (Neon/Supabase/Railway/local),
# and set BETTER_AUTH_SECRET to a long random string (e.g. `openssl rand -hex 32`)

npx prisma generate
npx prisma migrate dev --name init

# optional: sanity-check the better-auth section of prisma/schema.prisma against
# whatever better-auth version actually installed (library schemas change):
npm run auth:generate

npm run seed     # loads demo categories/store/products (not login credentials — see below)
npm run dev       # starts on http://localhost:5000
```

**Creating real logins:** better-auth manages its own `Account`/`Session` rows
separately from `User`, so passwords must be created through
`POST /api/auth/sign-up/email` (or the Register page in the frontend) rather
than by editing the database directly. Sign up once as `SELLER`, once as
`CUSTOMER`; for an `ADMIN`, sign up normally then flip the role directly in
the database (`UPDATE "user" SET role = 'ADMIN' WHERE email = '...'`), since
the app deliberately blocks self-assigning ADMIN at signup.

## 2. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:5000/api
# NEXT_PUBLIC_AUTH_URL=http://localhost:5000

npm run dev        # starts on http://localhost:3000
```

## What changed under the hood

- **`prisma/schema.prisma`** — every Mongoose model was ported to a Postgres
  table. Sub-documents with a flexible/variable shape (addresses, product
  variants, specifications, SEO block, order timeline, ticket messages,
  AI conversation messages) are kept as `Json` columns rather than being
  fully normalized, to keep the same flexible shape the frontend already
  expects. Real relations (users, orders, products, reviews, etc.) are proper
  foreign keys.
- **`src/lib/auth.js`** — the better-auth instance, using
  `@better-auth/prisma-adapter` against the same Postgres database. Extra
  ShopNest fields (`role`, `status`, `phone`) are registered as
  `additionalFields` on the User model. A `databaseHooks.user.create` hook
  reproduces the old rule that nobody can self-register as `ADMIN`.
- **`src/middleware/auth.js`** — `protect`/`restrictTo`/`optionalAuth` now
  check a better-auth session instead of verifying a hand-rolled JWT.
- All controllers were rewritten from Mongoose queries to Prisma Client
  calls; Mongo `_id` became Prisma's `id` (cuid strings) everywhere,
  including in the frontend (`product._id` → `product.id`, etc.).
- Checkout (`createOrder`) now runs inside a `prisma.$transaction(...)` so
  stock decrements, coupon usage, and cart clearing stay consistent — this
  replaces the sequential `.save()` calls Mongoose used.
- The frontend is now the Next.js **App Router**: every old page under
  `src/pages/**` became `src/app/**/page.jsx`, `react-router-dom`'s
  `useNavigate`/`Link`/`useParams` became `next/navigation`'s
  `useRouter`/`next/link`'s `Link`/`useParams`, and role-gated routes use a
  client-side `<PrivateRoute roles={[...]}>` wrapper (same behavior as the
  old one, just adapted to `next/navigation`).
- Login/register no longer POST to custom `/api/auth/login` endpoints —
  they call better-auth's `signIn.email` / `signUp.email` via
  `frontend/src/lib/auth-client.js`, and `withCredentials` cookies do the
  rest. `GET /api/auth/me` and `PATCH /api/auth/me` were kept for the
  ShopNest-specific profile fields better-auth doesn't manage.

## AI features

Unchanged — set `ANTHROPIC_API_KEY` in `backend/.env` to get real AI replies
for the shopping assistant, product description generator, review
summarizer, and comparison tool. Without a key, every AI endpoint falls back
to a clearly-labeled demo response so the app still works end-to-end.

---

# Pushing this to your existing GitHub repo

You said you already pushed the old (Vite + Mongo) zip yesterday, and your
repo now has `main`, `development`, and 6 member branches. Here's how to
replace the old code with this version and get it onto `development` (and
from there, your teammates merge into their own branches as usual).

## Option A — replace everything on `development` (recommended)

```bash
# 1. Clone your repo if you don't already have it locally, then:
cd shopnest              # your existing repo folder
git checkout development
git pull origin development

# 2. Wipe the old app code (keep .git, README, etc. if you want — adjust as needed)
rm -rf backend frontend

# 3. Copy in the new backend/ and frontend/ folders from this delivery
#    (unzip shopnest-nextjs-postgres.zip somewhere, then copy):
cp -r /path/to/unzipped/shopnest/backend  .
cp -r /path/to/unzipped/shopnest/frontend .

# 4. Stage and commit
git add -A
git commit -m "[MODIFIED]: Migrate frontend to Next.js and backend to PostgreSQL (Prisma) + better-auth"

# 5. Push to development
git push origin development
```

## Option B — do it as a feature branch + PR (safer for a team repo)

```bash
git checkout development
git pull origin development
git checkout -b migrate/nextjs-postgres-betterauth

rm -rf backend frontend
cp -r /path/to/unzipped/shopnest/backend  .
cp -r /path/to/unzipped/shopnest/frontend .

git add -A
git commit -m "[MODIFIED]: Migrate frontend to Next.js and backend to PostgreSQL (Prisma) + better-auth"
git push origin migrate/nextjs-postgres-betterauth
```

Then open a Pull Request from `migrate/nextjs-postgres-betterauth` into
`development` on GitHub, get it reviewed, and merge — this fits your SRS's
own rule that `development` is the integration branch and merges happen via
PR.

## Getting it onto your 6 member branches

Your SRS says branches are never deleted and every member works off their
own branch, merging into `development`. Once `development` has this new
code, each teammate updates their own branch the same way:

```bash
git checkout <member-branch-name>
git pull origin development     # or: git merge development
# resolve any conflicts, then
git push origin <member-branch-name>
```

If a teammate has uncommitted work of their own on top of the old stack,
have them commit/stash it first, then merge `development` in — don't force-push
over their branch.

## Commit message convention (per your SRS §45)

Since this is a full migration, one clear commit is enough, but if you want
to break it up to match your team's convention:

```
[MODIFIED]: Replace MongoDB models with PostgreSQL/Prisma schema
[MODIFIED]: Replace custom JWT auth with better-auth
[MODIFIED]: Migrate frontend from Vite/React Router to Next.js App Router
[UPDATED]: Update all controllers to use Prisma Client instead of Mongoose
[DONE]: Complete backend + frontend migration to Next.js/Postgres/better-auth
```

## Don't forget

- Add `backend/.env` and `frontend/.env.local` to your **local** setup only —
  both `.gitignore` files already exclude them, so real secrets (DB URL,
  `BETTER_AUTH_SECRET`, `ANTHROPIC_API_KEY`) never get committed.
- After pulling on any machine: run `npm install` in both `backend/` and
  `frontend/`, then `npx prisma generate` in `backend/` before starting the
  dev server — Prisma's generated client isn't committed to git.
