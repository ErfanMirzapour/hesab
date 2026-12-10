# Hesab

A small personal finance app: record income and expenses in toman (IRT), tag them, filter and sort, and see charts. Dates use the Jalali calendar.

Stack: [Vinext](https://vinext.dev/) (Next.js App Router APIs on Vite 8) · React 19 · Supabase (auth + Postgres with row-level security) · Tailwind CSS 4 · Recharts · Vazirmatn.

## Pages

- **Dashboard**: pick a day, week, month, season, year or custom range and step through periods. Spent / income / saved / balance with a comparison to the previous period and a month-end projection, spending pace (running total vs the previous period) or per-day/week/month bars, tag totals against the previous period, cash flow over recent periods, estimated balance over time, spending by weekday, biggest expenses and recently added entries. Charts link into Transactions.
- **Transactions**: search, filter by type, tags, Jalali month and custom date range, sort by date / amount / title, add, edit and delete.
- **Tags**: every tag with entry count, this month's amount and last use; edit name and color, see stats, merge into another tag, delete.

## Install on iPhone

Open the deployed Hesab site in Safari and complete any sign-in prompts. From Safari's Share menu, choose **Add to Home Screen**, turn on **Open as Web App** if shown, and tap **Add**. Launch Hesab from the new Home Screen icon.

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

## Private deployment

Vercel previews use Nitro's Vercel adapter. `vercel.json` selects the adapter and disables the Next.js builder; Nitro generates Vercel Build Output API artifacts under `.vercel/output/`. To validate that output locally, run `NITRO_PRESET=vercel pnpm build`. Default local builds continue to use Vinext's Node server.

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel and enable Vercel Authentication for All Deployments. Use your existing Supabase account and disable new sign-ups in Supabase Authentication. Keep local mode off on Vercel.

Deploy the updated `sms-import` Supabase Edge Function with its existing per-user import-token authentication. Apply the balance migration before deploying the app. Apply the note-removal migration after both the updated app and Edge Function are live. It archives previous notes in a private database schema.

The balance defaults to total income minus expenses. Saving a balance sets a new starting amount. Transactions recorded after the save update it, including entries with earlier transaction dates. Editing the balance again starts a new calculation.

## Database

The schema is in `supabase/migrations/`. Apply it with the Supabase CLI (`supabase db push`) or paste it into the SQL editor. Every table has RLS so each signed-in user only sees their own rows. Amounts are stored as whole toman in a `bigint`.

## Checks

Run `pnpm lint`, `pnpm test`, and `pnpm build`. CI runs these on pushes and pull requests. Apply database migrations before deploying code that depends on them.

The spending-by-tag chart divides an expense equally across its tags so its total matches actual spending. Tag detail statistics still attribute the full expense to each tag.

## Releasing a version

1. Update `version` in `package.json`. Use a patch bump for fixes and a minor bump for features. Use a minor bump for breaking changes during `0.x` development, and a major bump for breaking changes once the app reaches `1.0.0`.
2. Add the matching version and user-facing notes at the top of `src/lib/releases.ts`, keeping earlier entries below it. CI checks that the latest entry matches the app version.
3. After merging the release changes, tag the release commit with `git tag -a vX.Y.Z -m "Release vX.Y.Z" <release-commit>` and push the tag with `git push origin vX.Y.Z`. Build or deploy that commit to ship the release.

The app shows the version from `package.json` in the desktop sidebar and mobile header. Selecting it opens the release notes.
