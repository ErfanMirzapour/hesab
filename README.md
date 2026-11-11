# Hesab

A small personal finance app: record income and expenses in toman (IRT), tag them, filter and sort, and see charts. Dates use the Jalali calendar.

Stack: Next.js 15 (App Router) · Supabase (auth + Postgres with row-level security) · Tailwind CSS 4 · Recharts · Vazirmatn.

## Pages

- **Dashboard**: balance, this month's income / expenses / savings, 6-month income vs expenses bars, spending-by-tag donut, recent entries.
- **Transactions**: search, filter by type, tags and period, sort by date / amount / title, add, edit and delete.
- **Tags**: every tag with entry count, this month's amount and last use; edit name and color, see stats, merge into another tag, delete.

## Running locally

```bash
cp .env.example .env.local   # Supabase URL and publishable key
pnpm install --frozen-lockfile
pnpm dev
```

Set `NEXT_PUBLIC_LOCAL_MODE=1` to try the app without Supabase. Data then lives in the browser's localStorage and is seeded with sample entries.

## Public deployment

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for the deployed app, apply the database migration, and configure the production origin in Supabase Authentication's URL settings so confirmation emails return to the site. Enable sign-ups if visitors should be able to create accounts. Do not use local mode for a shared account-based deployment: it stores data only in each browser.

Set `NEXT_PUBLIC_SITE_URL` to the public production origin (for example `https://example.com`) at build time. This supplies the canonical URL and sitemap. The public home page is indexable; the dashboard, transactions, tags, and login pages are excluded from search indexing. Submit `/sitemap.xml` to your search engine's webmaster tools after deployment if desired. Indexing is ultimately controlled by each search engine.

## Database

The schema is in `supabase/migrations/`. Apply it with the Supabase CLI (`supabase db push`) or paste it into the SQL editor. Every table has RLS so each signed-in user only sees their own rows. Amounts are stored as whole toman in a `bigint`.

After creating your own account, you can turn off new sign-ups in Supabase (Authentication → Sign In / Providers → "Allow new users to sign up") so nobody else can register.

## Checks

Run `pnpm lint`, `pnpm test`, and `pnpm build`. CI runs these on pushes and pull requests. Apply database migrations before deploying code that depends on them.

The spending-by-tag chart divides an expense equally across its tags so its total matches actual spending. Tag detail statistics still attribute the full expense to each tag.
