"use client";

import { PageHeader } from "@/components/AppShell";
import { MonthlyBars, NetCashFlowBars, SpendingBars, TagDonut } from "@/components/Charts";
import { EntryModal } from "@/components/EntryModal";
import { EntryRow } from "@/components/EntryRow";
import { IncludeExcludedToggle } from "@/components/IncludeExcludedToggle";
import { tagPalette } from "@/lib/colors";
import { inDateRange, spendingBuckets, spendingIncreases, spendingRanges, type DateRange, type SpendingPeriod } from "@/lib/dashboard";
import { formatIRT } from "@/lib/format";
import { compareEntries, formatJalali, monthKey, monthKeyLabel, todayIso } from "@/lib/jalali";
import { counted, monthlySeries, spendingByTag, totals } from "@/lib/stats";
import { useStore } from "@/lib/store";
import type { Entry } from "@/lib/types";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, ChevronRight, PiggyBank, Plus, Wallet } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

const periods = [
  { value: "week", label: "This week", comparison: "Same days last week" },
  { value: "month", label: "This month", comparison: "Same days last month" },
  { value: "eightWeeks", label: "Last 8 weeks", comparison: "Same span 8 weeks earlier" },
] as const;

const delta = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);

function rangeLabel({ start, end }: DateRange) {
  return start === end ? formatJalali(end) : `${formatJalali(start, true)} – ${formatJalali(end)}`;
}

export default function Dashboard() {
  const { entries, balance, balanceCheckpoint, tagById, loading, openAdd, includeExcluded } = useStore();
  const [editing, setEditing] = useState<Entry | null>(null);
  const [period, setPeriod] = useState<SpendingPeriod>("week");
  const today = todayIso();
  const cur = monthKey(today);
  const statEntries = useMemo(() => counted(entries, includeExcluded), [entries, includeExcluded]);

  const d = useMemo(() => {
    const month = spendingRanges(today, "month");
    const week = spendingRanges(today, "week");
    const monthEntries = inDateRange(statEntries, month.current);
    const weekExpense = totals(inDateRange(statEntries, week.current)).expense;
    return {
      now: totals(monthEntries),
      compared: totals(inDateRange(monthEntries, month.comparison)),
      prev: totals(inDateRange(statEntries, month.previous)),
      weekExpense,
      weekDelta: weekExpense - totals(inDateRange(statEntries, week.previous)).expense,
      series: monthlySeries(statEntries.filter((e) => e.occurred_on <= today), 6, cur),
      byTag: spendingByTag(monthEntries),
      biggest: inDateRange(entries, month.current).filter((e) => e.kind === "expense" && (includeExcluded || !e.excluded))
        .sort((a, b) => b.amount - a.amount || compareEntries(b, a)).slice(0, 3),
      recent: [...entries].sort((a, b) => compareEntries(b, a)).slice(0, 7),
    };
  }, [entries, statEntries, includeExcluded, cur, today]);

  const spending = useMemo(() => {
    const { current, comparison, previous } = spendingRanges(today, period);
    return {
      current,
      comparison,
      buckets: spendingBuckets(statEntries, current, period === "eightWeeks"),
      changes: spendingIncreases(inDateRange(statEntries, comparison), inDateRange(statEntries, previous)),
    };
  }, [statEntries, period, today]);

  const comparisonLabel = periods.find(({ value }) => value === period)?.comparison;
  const savingsRate = d.now.income ? Math.round((d.now.net / d.now.income) * 100) : null;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Overview for ${monthKeyLabel(cur)}`}>
        <IncludeExcludedToggle />
        <button className="btn-primary hidden lg:inline-flex" onClick={openAdd}>
          <Plus size={16} /> Add entry
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <Stat
          label="Spent this week"
          value={d.weekExpense}
          icon={<CalendarDays size={18} />}
          tone="expense"
          featured
          hint={d.weekDelta === 0 ? "Same as this point last week" : (
            <><strong className={d.weekDelta > 0 ? "text-expense" : "text-income-ink"}>{formatIRT(Math.abs(d.weekDelta))} {d.weekDelta > 0 ? "more" : "less"}</strong> than this point last week</>
          )}
          loading={loading}
        />
        <Stat label="Recorded balance" value={balance} icon={<Wallet size={18} />} tone="brand" hint={balanceCheckpoint ? "Since last balance edit" : "All time"} loading={loading} />
        <Stat label="Income this month" value={d.now.income} icon={<ArrowDownLeft size={18} />} tone="income" delta={delta(d.compared.income, d.prev.income)} loading={loading} />
        <Stat label="Expenses this month" value={d.now.expense} icon={<ArrowUpRight size={18} />} tone="expense" delta={delta(d.compared.expense, d.prev.expense)} invertDelta loading={loading} />
        <Stat
          label="Net this month"
          value={d.now.net}
          icon={<PiggyBank size={18} />}
          tone="brand"
          hint={savingsRate === null ? "No income yet" : `${savingsRate}% of income`}
          loading={loading}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.62fr)]">
        <section className="card min-w-0 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">Spending trend</h2>
              <p className="mt-0.5 text-xs text-muted">{rangeLabel(spending.current)}</p>
            </div>
            <div role="group" aria-label="Spending period" className="flex flex-wrap gap-0.5 rounded-[10px] bg-canvas p-1">
              {periods.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={period === value}
                  onClick={() => setPeriod(value)}
                  className={`min-h-9 cursor-pointer rounded-lg px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-brand ${period === value ? "bg-surface text-brand shadow-sm" : "text-muted hover:text-ink"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {loading ? <ChartPlaceholder text="Loading spending…" /> : spending.buckets.some(({ expense }) => expense > 0)
            ? <SpendingBars data={spending.buckets} />
            : <ChartPlaceholder text="No expenses in this period." />}
        </section>
        <section className="card min-w-0 p-4 sm:p-5">
          <h2 className="text-base font-bold">What changed</h2>
          <p className="mt-0.5 text-xs text-muted">Biggest spending increases vs. {comparisonLabel?.toLowerCase()}</p>
          {loading || !spending.changes.length ? (
            <p className="mt-5 text-sm text-muted">{loading ? "Loading tag changes…" : "No spending increases in this comparison."}</p>
          ) : (
            <>
              <ul className="mt-3 divide-y divide-line">
                {spending.changes.map(({ tagId, increase }) => {
                  const tag = tagId ? tagById.get(tagId) : null;
                  return (
                    <li key={tagId ?? "untagged"}>
                      <Link
                        href={{ pathname: "/transactions", query: { tag: tagId ?? "untagged", from: spending.comparison.start, to: spending.comparison.end, kind: "expense", counting: includeExcluded ? "all" : "counted" } }}
                        className="flex min-h-12 items-center gap-2.5 rounded-md py-2 text-sm hover:bg-subtle focus-visible:outline-2 focus-visible:outline-brand"
                      >
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: tag ? tagPalette(tag.color).base : "#98A2B3" }} />
                        <span className="min-w-0 flex-1 truncate font-medium">{tag?.name ?? (tagId ? "Unknown tag" : "Untagged")}</span>
                        <span className="shrink-0 font-semibold tabular text-expense">+{formatIRT(increase)}</span>
                        <ChevronRight size={15} aria-hidden className="shrink-0 text-muted" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-xs text-muted">Expenses with multiple tags are split equally.</p>
            </>
          )}
        </section>

        <section className="card min-w-0 p-4 sm:p-5">
          <h2 className="text-base font-bold">Net cash flow</h2>
          <p className="mt-0.5 mb-4 text-xs text-muted">Income minus expenses over six Jalali months</p>
          {loading ? <ChartPlaceholder text="Loading cash flow…" /> : d.series.some(({ income, expense }) => income || expense)
            ? <NetCashFlowBars data={d.series} currentMonth={cur} />
            : <ChartPlaceholder text="No recorded income or expenses in this period." />}
        </section>
        <section className="card min-w-0 overflow-hidden">
          <h2 className="px-4 pt-4 sm:px-5 sm:pt-5 text-base font-bold">Biggest expenses this month</h2>
          {loading || !d.biggest.length ? (
            <p className="px-4 py-5 text-sm text-muted sm:px-5">{loading ? "Loading expenses…" : "No expenses this month."}</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {d.biggest.map((e) => <li key={e.id}><EntryRow entry={e} onEdit={setEditing} /></li>)}
            </ul>
          )}
        </section>

        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="flex-1 text-base font-bold">Income vs expenses</h2>
            <Legend color="#12B76A" label="Income" />
            <Legend color="#E5484D" label="Expenses" />
          </div>
          <MonthlyBars data={d.series} />
        </section>
        <section className="card p-5">
          <h2 className="text-base font-bold">Spending by tag</h2>
          <p className="mb-4 text-xs text-muted">Expenses with multiple tags are split equally.</p>
          <TagDonut data={d.byTag} tagById={tagById} />
        </section>
      </div>

      <section className="card mt-4 overflow-hidden">
        <div className="flex items-center px-5 pt-5 pb-2">
          <h2 className="flex-1 text-base font-bold">Recent entries</h2>
          <Link href="/transactions" className="text-sm font-semibold text-brand hover:underline">View all</Link>
        </div>
        {d.recent.length === 0 && !loading ? (
          <div className="px-5 pt-4 pb-8 text-sm text-muted">
            Nothing here yet.{" "}
            <button onClick={openAdd} className="font-semibold text-brand hover:underline cursor-pointer">Add your first entry</button>
          </div>
        ) : (
          <div className="divide-y divide-line pb-2">
            {d.recent.map((e) => (
              <EntryRow key={e.id} entry={e} onEdit={setEditing} />
            ))}
          </div>
        )}
      </section>
      <EntryModal open={!!editing} entry={editing} onClose={() => setEditing(null)} />
    </>
  );
}

function ChartPlaceholder({ text }: { text: string }) {
  return <div className="grid h-52 place-items-center rounded-lg bg-subtle px-4 text-center text-sm text-muted sm:h-56">{text}</div>;
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted">
      <span className="size-2.5 rounded-sm" style={{ background: color }} /> {label}
    </span>
  );
}

function Stat({
  label, value, icon, tone, hint, delta, invertDelta, loading, featured,
}: {
  label: string; value: number; icon: React.ReactNode; tone: "brand" | "income" | "expense";
  hint?: React.ReactNode; delta?: number | null; invertDelta?: boolean; loading: boolean; featured?: boolean;
}) {
  const toneCls = { brand: "bg-brand-soft text-brand", income: "bg-income-soft text-income-ink", expense: "bg-expense-soft text-expense" }[tone];
  const good = delta != null && (invertDelta ? delta <= 0 : delta >= 0);
  return (
    <div className={`card min-w-0 p-3.5 sm:p-4 ${featured ? "col-span-2 border-brand/30 bg-brand-soft/45 xl:col-span-1" : ""}`}>
      <div className="flex items-center gap-2">
        <div className={`flex size-8 shrink-0 items-center justify-center rounded-[9px] ${toneCls}`}>{icon}</div>
        <div className="text-[13px] font-medium text-muted">{label}</div>
      </div>
      <div className={`mt-3 text-[19px] leading-tight font-bold tabular sm:text-[21px] ${value < 0 ? "text-expense" : ""}`}>{loading ? "…" : formatIRT(value)}</div>
      <div className="mt-1 text-xs text-muted">
        {loading ? "Loading…" : delta != null ? (
          <>
            <span className={`font-semibold ${good ? "text-income-ink" : "text-expense"}`}>
              {delta > 0 ? "+" : ""}{delta}%
            </span>{" "}
            vs same days last month
          </>
        ) : (
          hint ?? "No total for those days last month"
        )}
      </div>
    </div>
  );
}
