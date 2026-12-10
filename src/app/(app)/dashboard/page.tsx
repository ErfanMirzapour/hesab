"use client";

import { PageHeader } from "@/components/AppShell";
import { BalanceChart, BucketBars, CashFlowChart, EXPENSE, INCOME, BRAND, PREVIOUS, PaceChart, WeekdayBars } from "@/components/Charts";
import { EntryModal } from "@/components/EntryModal";
import { EntryRow } from "@/components/EntryRow";
import { IncludeExcludedToggle } from "@/components/IncludeExcludedToggle";
import { PeriodPicker } from "@/components/PeriodPicker";
import { tagPalette } from "@/lib/colors";
import { formatCompact, formatIRT } from "@/lib/format";
import { compareEntries, formatJalali, isIsoDate, shiftDate, todayIso } from "@/lib/jalali";
import {
  balanceSeries, customPeriod, inRange, paceSeries, periodBuckets, periodContaining, periodHistory, periodLabel, periodWindow, previousName,
  rangeLength, rangeText, spendingFacts, tagComparison, weekdayAverages, type Bucket, type CalendarKind, type DateRange, type Period,
} from "@/lib/period";
import { counted, totals } from "@/lib/stats";
import { useStore } from "@/lib/store";
import type { Entry, Kind, Tag } from "@/lib/types";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Plus, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";

const CALENDAR_KINDS: CalendarKind[] = ["day", "week", "month", "season", "year"];
const HISTORY_COUNT: Record<Period["kind"], number> = { day: 7, week: 8, month: 6, season: 4, year: 3, custom: 6 };
const HISTORY_NOUN: Record<Period["kind"], string> = { day: "days", week: "weeks", month: "months", season: "seasons", year: "years", custom: "periods of the same length" };

function parsePeriod(params: URLSearchParams, today: string): Period {
  const view = params.get("view");
  if (view === "custom") {
    const from = params.get("from") ?? "";
    const to = params.get("to") ?? "";
    if (isIsoDate(from) && isIsoDate(to)) return customPeriod(from, to);
  }
  const date = params.get("date") ?? "";
  const kind = CALENDAR_KINDS.find((k) => k === view) ?? "month";
  return periodContaining(kind, isIsoDate(date) ? date : today);
}

function periodQuery(p: Period) {
  return p.kind === "custom" ? `view=custom&from=${p.start}&to=${p.end}` : `view=${p.kind}&date=${p.start}`;
}

function transactionsHref(range: DateRange, extra: Record<string, string>, includeExcluded: boolean) {
  return { pathname: "/transactions", query: { from: range.start, to: range.end, counting: includeExcluded ? "all" : "counted", ...extra } };
}

export default function DashboardPage() {
  return (
    <Suspense>
      <Dashboard />
    </Suspense>
  );
}

function Dashboard() {
  const { entries, balance, balanceCheckpoint, tagById, loading, openAdd, includeExcluded } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const today = todayIso();
  const query = params.toString();
  const period = useMemo(() => parsePeriod(new URLSearchParams(query), today), [query, today]);
  const setPeriod = (p: Period) => router.replace(`/dashboard?${periodQuery(p)}`, { scroll: false });

  const [editing, setEditing] = useState<Entry | null>(null);
  const [chartView, setChartView] = useState<"pace" | "bars">("pace");
  const [tagKind, setTagKind] = useState<Kind>("expense");

  const stats = useMemo(() => counted(entries, includeExcluded), [entries, includeExcluded]);
  const win = useMemo(() => periodWindow(period, today), [period, today]);

  const d = useMemo(() => {
    const current = inRange(stats, win.elapsed);
    const comparable = totals(inRange(stats, win.comparable));
    const previous = totals(inRange(stats, win.previous));
    const now = totals(current);
    const history = periodHistory(stats, period, HISTORY_COUNT[period.kind], today);
    const balanceRange = rangeLength(period) >= 14 ? period : { start: shiftDate(period.end < today ? period.end : today, -29), end: period.end };
    // Short ranges say little about habits; look at least eight weeks back.
    const weekdayRange = win.elapsed && (rangeLength(win.elapsed) >= 56 ? win.elapsed : { start: shiftDate(win.elapsed.end, -55), end: win.elapsed.end });
    const balanceEnd = balanceSeries(stats, balance, { start: period.end, end: period.end }, today)[0]?.balance ?? null;
    return {
      now,
      comparable,
      previous,
      buckets: periodBuckets(stats, period, today),
      pace: rangeLength(period) > 1 ? paceSeries(stats, period, today) : [],
      facts: spendingFacts(stats, win.elapsed),
      tags: { expense: tagComparison(current, inRange(stats, win.previous), "expense"), income: tagComparison(current, inRange(stats, win.previous), "income") },
      history,
      balanceRange,
      balancePoints: balanceSeries(stats, balance, balanceRange, today),
      balanceEnd: period.end < today ? balanceEnd : null,
      weekdayRange,
      weekdays: weekdayRange ? weekdayAverages(stats, weekdayRange) : [],
      biggest: inRange(entries, win.elapsed).filter((e) => e.kind === "expense" && (includeExcluded || !e.excluded))
        .sort((a, b) => b.amount - a.amount || compareEntries(b, a)).slice(0, 5),
      recent: [...entries].sort((a, b) => compareEntries(b, a)).slice(0, 6),
    };
  }, [stats, entries, win, period, today, balance, includeExcluded]);

  const prevName = previousName(period, win.partial);
  const projected = d.pace.length && win.isCurrent ? d.pace.at(-1)?.projected ?? null : null;
  const savingsRate = d.now.income ? Math.round((d.now.net / d.now.income) * 100) : null;
  const hasExpenses = d.now.expense > 0;
  const showPace = d.pace.length > 0 && chartView === "pace";
  const bucketNoun = { hour: "hour", day: "day", week: "week", month: "month" }[d.buckets.grain];
  const elapsedBuckets = d.buckets.buckets.filter((b) => !b.future);
  const bucketAverage = d.buckets.grain === "hour" || !elapsedBuckets.length ? null : d.now.expense / elapsedBuckets.length;
  const notStarted = !win.elapsed;

  const openBucket = (b: Bucket) => router.push(`/transactions?from=${b.start}&to=${b.end}&kind=expense&counting=${includeExcluded ? "all" : "counted"}`);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Where your money came from and where it went">
        <IncludeExcludedToggle />
        <button className="btn-primary hidden lg:inline-flex" onClick={openAdd}>
          <Plus size={16} /> Add entry
        </button>
      </PageHeader>

      <PeriodPicker period={period} today={today} onChange={setPeriod} />

      {notStarted && (
        <div className="card mb-4 p-4 text-sm text-muted">This period hasn’t started yet. Pick an earlier one to see your numbers.</div>
      )}

      {/* ---------- Headline numbers ---------- */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Spent" value={d.now.expense} icon={<ArrowUpRight size={18} />} tone="expense" loading={loading}>
          <Change now={d.comparable.expense} before={d.previous.expense} lowerIsBetter against={prevName} />
          {projected != null ? (
            <div>On pace for <strong className="text-ink">{formatIRT(projected)}</strong></div>
          ) : win.elapsedDays > 1 ? (
            <div>{formatIRT(d.facts.perDay)} a day on average</div>
          ) : null}
        </Stat>
        <Stat label="Income" value={d.now.income} icon={<ArrowDownLeft size={18} />} tone="income" loading={loading}>
          <Change now={d.comparable.income} before={d.previous.income} against={prevName} />
        </Stat>
        <Stat label="Saved" value={d.now.net} icon={<PiggyBank size={18} />} tone="brand" loading={loading}>
          <div>
            {savingsRate === null ? (d.now.expense ? "No income in this period" : "Nothing recorded yet")
              : savingsRate >= 0 ? <><strong className="text-income-ink">{savingsRate}%</strong> of income kept</>
              : <><strong className="text-expense">{Math.abs(savingsRate)}%</strong> more spent than earned</>}
          </div>
          {d.previous.income || d.previous.expense ? (
            <div>
              {d.comparable.net - d.previous.net >= 0 ? "▲" : "▼"} {formatIRT(Math.abs(d.comparable.net - d.previous.net))} vs {prevName}
            </div>
          ) : null}
        </Stat>
        <Stat label="Balance now" value={balance} icon={<Wallet size={18} />} tone="brand" loading={loading}>
          <div>{balanceCheckpoint ? `Since you set it on ${formatJalali(balanceCheckpoint.set_at.slice(0, 10))}` : "All income minus all expenses"}</div>
          {d.balanceEnd != null && <div>About {formatIRT(d.balanceEnd)} at the end of this period</div>}
        </Stat>
      </div>

      {/* ---------- Spending over time + where it went ---------- */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <section className="card min-w-0 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold">{showPace ? "Spending pace" : `Spending by ${bucketNoun}`}</h2>
              <p className="mt-0.5 text-xs text-muted">
                {showPace ? `Running total compared with ${periodLabel(win.previousPeriod)}` : `${rangeText(period)} · click a bar to see its entries`}
              </p>
            </div>
            {d.pace.length > 0 && (
              <Segmented
                label="Chart type"
                value={chartView}
                onChange={setChartView}
                options={[{ value: "pace", label: "Running total" }, { value: "bars", label: `Per ${bucketNoun}` }]}
              />
            )}
          </div>
          {loading ? <Placeholder text="Loading spending…" /> : !hasExpenses && !d.pace.some((p) => p.previous) ? (
            <Placeholder text="No expenses in this period." />
          ) : showPace ? (
            <>
              <PaceChart data={d.pace} previousLabel={periodLabel(win.previousPeriod)} />
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                <Legend color={EXPENSE} label="This period" />
                {projected != null && <Legend color={EXPENSE} label="At this pace" dashed />}
                <Legend color={PREVIOUS} label={periodLabel(win.previousPeriod)} />
              </div>
            </>
          ) : (
            <BucketBars buckets={d.buckets.buckets} average={bucketAverage} onSelect={openBucket} />
          )}
          {d.buckets.grain === "hour" && d.buckets.untimed > 0 && !showPace && (
            <p className="mt-2 text-xs text-muted">{d.buckets.untimed} expense{d.buckets.untimed === 1 ? "" : "s"} without a time {d.buckets.untimed === 1 ? "isn’t" : "aren’t"} shown by hour.</p>
          )}
          {!loading && win.elapsed && (
            <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Fact label="Expenses" value={String(d.facts.count)} />
              {win.elapsedDays > 1 ? (
                <>
                  <Fact label="Daily average" value={formatCompact(Math.round(d.facts.perDay))} title={formatIRT(d.facts.perDay)} />
                  <Fact label="No-spend days" value={`${d.facts.noSpendDays} of ${win.elapsedDays}`} />
                  <Fact
                    label="Biggest day"
                    value={d.facts.busiest ? formatCompact(d.facts.busiest.amount) : "—"}
                    detail={d.facts.busiest ? formatJalali(d.facts.busiest.date, true) : undefined}
                    title={d.facts.busiest ? formatIRT(d.facts.busiest.amount) : undefined}
                  />
                </>
              ) : (
                <>
                  <Fact label="Largest" value={d.biggest[0] ? formatCompact(d.biggest[0].amount) : "—"} />
                  <Fact label={`vs ${prevName}`} value={signedCompact(d.now.expense - d.previous.expense)} />
                  <Fact label="Income" value={formatCompact(d.now.income)} />
                </>
              )}
            </dl>
          )}
        </section>

        <section className="card min-w-0 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold">{tagKind === "expense" ? "Where it went" : "Where it came from"}</h2>
              <p className="mt-0.5 text-xs text-muted">By tag, with {prevName} marked</p>
            </div>
            <Segmented label="Tag totals" value={tagKind} onChange={setTagKind} options={[{ value: "expense", label: "Spent" }, { value: "income", label: "Earned" }]} />
          </div>
          {loading ? <p className="py-6 text-sm text-muted">Loading tags…</p> : (
            <TagBreakdown
              rows={d.tags[tagKind]}
              kind={tagKind}
              tagById={tagById}
              hrefFor={(tagId) => win.elapsed ? transactionsHref(win.elapsed, { tag: tagId ?? "untagged", kind: tagKind }, includeExcluded) : "/transactions"}
            />
          )}
        </section>
      </div>

      {/* ---------- Trends ---------- */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="card min-w-0 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold">Cash flow</h2>
              <p className="mt-0.5 text-xs text-muted">Last {HISTORY_COUNT[period.kind]} {HISTORY_NOUN[period.kind]} · click one to open it</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Legend color={INCOME} label="Income" box />
              <Legend color={EXPENSE} label="Expenses" box />
              <Legend color={BRAND} label="Net" />
            </div>
          </div>
          {loading ? <Placeholder text="Loading cash flow…" /> : d.history.some((h) => h.income || h.expense) ? (
            <>
              <CashFlowChart data={d.history} selected={d.history.length - 1} onSelect={(i) => setPeriod(d.history[i].period)} />
              <CashFlowSummary history={d.history} />
            </>
          ) : <Placeholder text="Nothing recorded in these periods." />}
        </section>

        <section className="card min-w-0 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold">Balance over time</h2>
              <p className="mt-0.5 text-xs text-muted">{rangeText({ start: d.balanceRange.start, end: d.balancePoints.at(-1)?.date ?? d.balanceRange.end })} · worked back from your balance now</p>
            </div>
            {d.balancePoints.length > 1 && <BalanceChange points={d.balancePoints} />}
          </div>
          {loading ? <Placeholder text="Loading balance…" /> : d.balancePoints.length > 1 ? (
            <BalanceChart data={d.balancePoints} />
          ) : <Placeholder text="No balance history for this period." />}
        </section>
      </div>

      {/* ---------- Habits + biggest ---------- */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="card min-w-0 p-4 sm:p-5">
          <h2 className="text-base font-bold">Spending by weekday</h2>
          <p className="mt-0.5 mb-4 text-xs text-muted">
            Average per day{d.weekdayRange ? `, ${rangeText(d.weekdayRange)}` : ""}{win.elapsed && rangeLength(win.elapsed) < 56 ? " (8 weeks up to this period’s end)" : ""}
          </p>
          {loading ? <Placeholder text="Loading…" /> : d.weekdays.some((w) => w.average > 0) ? (
            <>
              <WeekdayBars data={d.weekdays} />
              <WeekdayNote data={d.weekdays} />
            </>
          ) : <Placeholder text="No expenses to find a pattern in yet." />}
        </section>

        <section className="card min-w-0 overflow-hidden">
          <div className="flex items-start gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold">Biggest expenses</h2>
              <p className="mt-0.5 text-xs text-muted">{win.elapsed ? rangeText(win.elapsed) : periodLabel(period)}</p>
            </div>
            {win.elapsed && d.biggest.length > 0 && (
              <Link href={transactionsHref(win.elapsed, { kind: "expense" }, includeExcluded)} className="text-sm font-semibold text-brand hover:underline">View all</Link>
            )}
          </div>
          {loading || !d.biggest.length ? (
            <p className="px-4 py-5 text-sm text-muted sm:px-5">{loading ? "Loading expenses…" : "No expenses in this period."}</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {d.biggest.map((e) => (
                <li key={e.id} className="relative">
                  <EntryRow entry={e} onEdit={setEditing} />
                  {d.now.expense > 0 && (
                    <span className="pointer-events-none absolute bottom-0 left-0 h-0.5 bg-expense/40" style={{ width: `${Math.min(100, (e.amount / d.now.expense) * 100)}%` }} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* ---------- Recent ---------- */}
      <section className="card mt-4 overflow-hidden">
        <div className="flex items-center px-5 pt-5 pb-2">
          <h2 className="flex-1 text-base font-bold">Recently added</h2>
          <Link href="/transactions" className="text-sm font-semibold text-brand hover:underline">View all</Link>
        </div>
        {d.recent.length === 0 && !loading ? (
          <div className="px-5 pt-4 pb-8 text-sm text-muted">
            Nothing here yet.{" "}
            <button onClick={openAdd} className="cursor-pointer font-semibold text-brand hover:underline">Add your first entry</button>
          </div>
        ) : (
          <div className="divide-y divide-line pb-2">
            {d.recent.map((e) => <EntryRow key={e.id} entry={e} onEdit={setEditing} />)}
          </div>
        )}
      </section>
      <EntryModal open={!!editing} entry={editing} onClose={() => setEditing(null)} />
    </>
  );
}

/* ---------- pieces ---------- */

function signedCompact(n: number) {
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${formatCompact(Math.abs(n))}`;
}

function Change({ now, before, against, lowerIsBetter }: { now: number; before: number; against: string; lowerIsBetter?: boolean }) {
  if (!now && !before) return <div>Nothing in {against} either</div>;
  if (!before) return <div>Nothing in {against}</div>;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return <div>Same as {against}</div>;
  const good = lowerIsBetter ? pct < 0 : pct > 0;
  return (
    <div>
      <strong className={good ? "text-income-ink" : "text-expense"}>{pct > 0 ? "▲" : "▼"} {Math.abs(pct)}%</strong> vs {against}
    </div>
  );
}

function Stat({ label, value, icon, tone, loading, children }: {
  label: string; value: number; icon: React.ReactNode; tone: "brand" | "income" | "expense"; loading: boolean; children?: React.ReactNode;
}) {
  const toneCls = { brand: "bg-brand-soft text-brand", income: "bg-income-soft text-income-ink", expense: "bg-expense-soft text-expense" }[tone];
  return (
    <div className="card min-w-0 p-3.5 sm:p-4">
      <div className="flex items-center gap-2">
        <div className={`flex size-8 shrink-0 items-center justify-center rounded-[9px] ${toneCls}`}>{icon}</div>
        <div className="text-[13px] font-medium text-muted">{label}</div>
      </div>
      <div className={`mt-3 text-[19px] leading-tight font-bold tabular sm:text-[22px] ${value < 0 ? "text-expense" : ""}`}>{loading ? "…" : formatIRT(value)}</div>
      <div className="mt-1.5 space-y-0.5 text-xs text-muted">{loading ? "Loading…" : children}</div>
    </div>
  );
}

function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="group" aria-label={label} className="flex gap-0.5 rounded-[10px] bg-canvas p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-8 cursor-pointer rounded-lg px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-brand ${value === o.value ? "bg-surface text-brand shadow-sm" : "text-muted hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Fact({ label, value, detail, title }: { label: string; value: string; detail?: string; title?: string }) {
  return (
    <div className="rounded-lg bg-subtle px-3 py-2" title={title}>
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-bold tabular">
        {value}
        {detail && <span className="ml-1 text-[11px] font-medium text-muted">{detail}</span>}
      </dd>
    </div>
  );
}

function Placeholder({ text }: { text: string }) {
  return <div className="grid h-56 place-items-center rounded-lg bg-subtle px-4 text-center text-sm text-muted sm:h-64">{text}</div>;
}

function Legend({ color, label, dashed, box }: { color: string; label: string; dashed?: boolean; box?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted">
      {box ? <span className="size-2.5 rounded-sm" style={{ background: color }} /> : (
        <span className="h-0 w-4 border-t-2" style={{ borderColor: color, borderStyle: dashed ? "dashed" : "solid", opacity: dashed ? 0.6 : 1 }} />
      )}
      {label}
    </span>
  );
}

const TAG_LIMIT = 7;

function TagBreakdown({ rows, kind, tagById, hrefFor }: {
  rows: { tagId: string | null; amount: number; previous: number }[];
  kind: Kind;
  tagById: Map<string, Tag>;
  hrefFor: (tagId: string | null) => Parameters<typeof Link>[0]["href"];
}) {
  const [all, setAll] = useState(false);
  if (!rows.length) {
    return <p className="py-6 text-sm text-muted">{kind === "expense" ? "No expenses in this period or the one before." : "No income in this period or the one before."}</p>;
  }
  const max = Math.max(...rows.map((r) => Math.max(r.amount, r.previous)));
  const total = rows.reduce((s, r) => s + r.amount, 0);
  const shown = all ? rows : rows.slice(0, TAG_LIMIT);
  return (
    <>
      <ul className="space-y-1">
        {shown.map((r) => {
          const tag = r.tagId ? tagById.get(r.tagId) : null;
          const color = tag ? tagPalette(tag.color).base : PREVIOUS;
          const diff = r.amount - r.previous;
          const worse = kind === "expense" ? diff > 0 : diff < 0;
          return (
            <li key={r.tagId ?? "untagged"}>
              <Link href={hrefFor(r.tagId)} className="block rounded-lg px-2 py-2 hover:bg-subtle focus-visible:outline-2 focus-visible:outline-brand">
                <div className="flex items-center gap-2 text-[13px]">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: color }} />
                  <span className="min-w-0 flex-1 truncate font-medium">{tag?.name ?? (r.tagId ? "Unknown tag" : "Untagged")}</span>
                  <span className="shrink-0 font-semibold tabular">{formatCompact(r.amount)}</span>
                  <span className="w-9 shrink-0 text-right text-[11px] text-muted tabular">{total ? `${Math.round((r.amount / total) * 100)}%` : ""}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="relative h-2 flex-1 rounded-full bg-canvas">
                    <div className="h-full rounded-full" style={{ width: `${(r.amount / max) * 100}%`, background: color }} />
                    {r.previous > 0 && (
                      <span className="absolute -top-0.5 h-3 w-0.5 rounded-full bg-ink/60" style={{ left: `calc(${(r.previous / max) * 100}% - 1px)` }} title={`Before: ${formatIRT(r.previous)}`} />
                    )}
                  </div>
                  <span className={`w-14 shrink-0 text-right text-[11px] font-semibold tabular ${diff === 0 ? "text-muted" : worse ? "text-expense" : "text-income-ink"}`}>
                    {diff === 0 ? "same" : signedCompact(diff)}
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="h-3 w-0.5 rounded-full bg-ink/60" /> Before · entries with several tags are split</span>
        {rows.length > TAG_LIMIT && (
          <button type="button" className="cursor-pointer font-semibold text-brand hover:underline" onClick={() => setAll(!all)}>
            {all ? "Show less" : `All ${rows.length}`}
          </button>
        )}
      </div>
    </>
  );
}

function CashFlowSummary({ history }: { history: { income: number; expense: number; net: number; future: boolean }[] }) {
  const past = history.filter((h) => !h.future);
  const income = past.reduce((s, h) => s + h.income, 0);
  const expense = past.reduce((s, h) => s + h.expense, 0);
  const rate = income ? Math.round(((income - expense) / income) * 100) : null;
  return (
    <dl className="mt-4 grid grid-cols-3 gap-2">
      <Fact label="Total saved" value={signedCompact(income - expense)} title={formatIRT(income - expense)} />
      <Fact label="Average net" value={signedCompact(Math.round((income - expense) / Math.max(1, past.length)))} />
      <Fact label="Savings rate" value={rate == null ? "—" : `${rate}%`} />
    </dl>
  );
}

function BalanceChange({ points }: { points: { balance: number }[] }) {
  const change = points.at(-1)!.balance - points[0].balance;
  return (
    <div className="text-right">
      <div className={`text-sm font-bold tabular ${change < 0 ? "text-expense" : "text-income-ink"}`}>{signedCompact(change)}</div>
      <div className="text-[11px] text-muted">over this range</div>
    </div>
  );
}

function WeekdayNote({ data }: { data: { detail: string; average: number }[] }) {
  const sorted = [...data].sort((a, b) => b.average - a.average);
  const top = sorted[0];
  const low = sorted.at(-1)!;
  return (
    <p className="mt-3 text-xs text-muted">
      You spend the most on <strong className="text-ink">{top.detail}s</strong> ({formatCompact(Math.round(top.average))} on average)
      {low.average < top.average ? <> and the least on <strong className="text-ink">{low.detail}s</strong> ({formatCompact(Math.round(low.average))})</> : null}.
    </p>
  );
}
