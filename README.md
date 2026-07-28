# TC Color Inventory (Color Desk)

Formula tracking + color inventory for This Corner, with clients synced in one-way from Square.

## Stack
- **Next.js** (App Router) — deployed on Vercel
- **Vercel Postgres** + **Prisma** — clients, products, color entries
- **Square Customers API** — one-way sync, on a schedule via Vercel Cron

## First-time setup

1. **Create the database**
   In the Vercel dashboard → your project → Storage → Create → Postgres.
   This automatically adds `POSTGRES_PRISMA_URL` and `POSTGRES_URL_NON_POOLING` to your project's env vars.

2. **Add the rest of the env vars** (Project Settings → Environment Variables):
   - `SQUARE_ACCESS_TOKEN` — from the Square Developer Dashboard (Production, Customers Read scope)
   - `CRON_SECRET` — any random string you generate yourself; protects the sync endpoint from being triggered by randoms

3. **Push the schema to the database** (locally, with `.env` pointing at the same Postgres):
   ```bash
   npm install
   npx prisma db push
   ```

4. **Deploy.** Vercel will build automatically on push to `main`. The cron in `vercel.json` hits
   `/api/square-sync` every 6 hours to pull new/updated Square customers in.

## Running a sync manually
```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<your-deployment>.vercel.app/api/square-sync
```

## How data flows
- **Square → this app, one-way.** Clients are never created here — they're created in Square and pulled in.
  Matching is by Square's `customer.id`, stored as `squareCustomerId` on each `Client` row.
- **Formulas** deduct the products used from `Product.stock` in the same transaction they're saved in.
- **Reorder tab** is anything where `stock <= threshold` — no push notifications yet (see below).

## Not built yet / next steps
- **Email/text low-stock alerts.** Needs an outbound email or SMS provider (e.g. Resend, Twilio) wired into
  the sync job or a separate cron — straightforward to add once you pick one.
- **Auth.** Currently anyone with the deployed URL can use the app. Fine for a 3-person shop; add a login
  (e.g. NextAuth with a simple allowlist) if that stops being true.
- **Editing/deleting** clients, products, or past entries — currently create/read/restock only.
