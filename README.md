# Hesab

A small personal finance app: record income and expenses in toman (IRT), tag them, filter and sort, and see charts. Dates use the Jalali calendar.

Stack: [Vinext](https://vinext.dev/) (Next.js App Router APIs on Vite 8) · React 19 · Supabase (auth + Postgres with row-level security) · Tailwind CSS 4 · Recharts · Vazirmatn.

## Pages

- **Dashboard**: balance, this month's income / expenses / savings, 6-month income vs expenses bars, spending-by-tag donut, recent entries.
- **Transactions**: search, filter by type, tags and period, sort by date / amount / title, add, edit and delete.
- **Tags**: every tag with entry count, this month's amount and last use; edit name and color, see stats, merge into another tag, delete.

## Running locally

Requires Node.js 22.22+ and pnpm 9.12.1.

```bash
cp .env.example .env.local   # Supabase URL and publishable key
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000.

Set `NEXT_PUBLIC_LOCAL_MODE=1` to try the app without Supabase. Data then lives in the browser's localStorage and is seeded with sample entries.

## Build and validation

```bash
pnpm check:compat
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm start
```

The production build is written to `dist/` and served by Vinext's Node server on port 3000. Keep `node_modules/` alongside the build. Set the `NEXT_PUBLIC_*` variables before building; their client-side values are embedded in the bundle. Use the same environment when starting the server so middleware and the browser agree on local mode and Supabase configuration.

Vinext resolves existing `next/link`, `next/navigation`, and `next/server` imports to its compatibility implementations. `next` remains a development dependency for TypeScript declarations and the existing ESLint rules; the development and production runtime use Vinext. The RSC plugin is installed for the App Router and registered automatically by Vinext.

## Public deployment

Vercel previews use Nitro's Vercel adapter. `vercel.json` selects the adapter and disables the Next.js builder; Nitro generates Vercel Build Output API artifacts under `.vercel/output/`. To validate that output locally, run `NITRO_PRESET=vercel pnpm build`. Default local builds continue to use Vinext's Node server.

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the deployed app, apply the database migration, and configure the production origin in Supabase Authentication's URL settings so confirmation emails return to the site. Enable sign-ups if visitors should be able to create accounts. Do not use local mode for a shared account-based deployment: it stores data only in each browser.

Set `NEXT_PUBLIC_SITE_URL` to the public production origin (for example `https://example.com`) at build time. This supplies the canonical URL and sitemap. The public home page is indexable; the dashboard, transactions, tags, and login pages are excluded from search indexing. Submit `/sitemap.xml` to your search engine's webmaster tools after deployment if desired. Indexing is ultimately controlled by each search engine.

## Database

The schema is in `supabase/migrations/`. Apply it with the Supabase CLI (`supabase db push`) or paste it into the SQL editor. Every table has RLS so each signed-in user only sees their own rows. Amounts are stored as whole toman in a `bigint`.

After creating your own account, you can turn off new sign-ups in Supabase (Authentication → Sign In / Providers → "Allow new users to sign up") so nobody else can register.

## Checks

Run `pnpm lint`, `pnpm test`, and `pnpm build`. CI runs these on pushes and pull requests. Apply database migrations before deploying code that depends on them.

The spending-by-tag chart divides an expense equally across its tags so its total matches actual spending. Tag detail statistics still attribute the full expense to each tag.
