# Hesab

A small personal finance app: record income and expenses in toman (IRT), tag them, filter and sort, and see charts. Dates use the Jalali calendar.

Stack: Next.js 15 (App Router) · Supabase (auth + Postgres with row-level security) · Tailwind CSS 4 · Recharts · Vazirmatn.

## Pages

- **Dashboard**: editable balance, this month's income / expenses / savings, 6-month income vs expenses bars, spending-by-tag donut, recent entries.
- **Transactions**: search, filter by type, tags, Jalali month and custom date range, sort by date / amount / title, add, edit and delete.
- **Tags**: every tag with entry count, this month's amount and last use; edit name and color, see stats, merge into another tag, delete.

## Running locally

```bash
cp .env.example .env.local   # Supabase URL and publishable key
pnpm install --frozen-lockfile
pnpm dev
```

Set `NEXT_PUBLIC_LOCAL_MODE=1` to try the app without Supabase. Data then lives in the browser's localStorage and is seeded with sample entries.

## Private deployment

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel and enable Vercel Authentication for All Deployments. Use your existing Supabase account and disable new sign-ups in Supabase Authentication. Keep local mode off on Vercel.

Deploy the updated `sms-import` Supabase Edge Function with its existing per-user import-token authentication. Apply the balance migration before deploying the app. Apply the note-removal migration after both the updated app and Edge Function are live. It archives previous notes in a private database schema.

The balance defaults to total income minus expenses. Saving a balance sets a new starting amount. Transactions recorded after the save update it, including entries with earlier transaction dates. Editing the balance again starts a new calculation.

## Database

The schema is in `supabase/migrations/`. Apply it with the Supabase CLI (`supabase db push`) or paste it into the SQL editor. Every table has RLS so each signed-in user only sees their own rows. Amounts are stored as whole toman in a `bigint`.

## Checks

Run `pnpm lint`, `pnpm test`, and `pnpm build`. CI runs these on pushes and pull requests. Apply database migrations before deploying code that depends on them.

The spending-by-tag chart divides an expense equally across its tags so its total matches actual spending. Tag detail statistics still attribute the full expense to each tag.
