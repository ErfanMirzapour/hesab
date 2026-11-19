"use client";

import { PageHeader } from "@/components/AppShell";
import { MonthlyBars, TagDonut } from "@/components/Charts";
import { EntryModal } from "@/components/EntryModal";
import { EntryRow } from "@/components/EntryRow";
import { IncludeExcludedToggle } from "@/components/IncludeExcludedToggle";
import { formatIRT } from "@/lib/format";
import { compareEntries, monthKeyLabel, shiftMonthKey } from "@/lib/jalali";
import { counted, currentMonthKey, inMonth, monthlySeries, spendingByTag, totals } from "@/lib/stats";
import { useStore } from "@/lib/store";
import type { Entry } from "@/lib/types";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Plus, Wallet } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function Dashboard() {
  const { entries, balance, balanceCheckpoint, tagById, loading, openAdd, includeExcluded } = useStore();
  const [editing, setEditing] = useState<Entry | null>(null);
  const cur = currentMonthKey();

  const d = useMemo(() => {
    const stat = counted(entries, includeExcluded);
    const now = totals(inMonth(stat, cur));
    const prev = totals(inMonth(stat, shiftMonthKey(cur, -1)));
    const recent = [...entries].sort((a, b) => compareEntries(b, a)).slice(0, 7);
    return {
      now,
      prev,
      series: monthlySeries(stat, 6, cur),
      byTag: spendingByTag(inMonth(stat, cur)),
      recent,
    };
  }, [entries, cur, includeExcluded]);

  const delta = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);
  const savingsRate = d.now.income ? Math.round((d.now.net / d.now.income) * 100) : null;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Overview for ${monthKeyLabel(cur)}`}>
        <IncludeExcludedToggle />
        <button className="btn-primary hidden lg:inline-flex" onClick={openAdd}>
          <Plus size={16} /> Add entry
        </button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Balance" value={balance} icon={<Wallet size={18} />} tone="brand" hint={balanceCheckpoint ? "Since last balance edit" : "All time"} loading={loading} />
        <Stat label="Income this month" value={d.now.income} icon={<ArrowDownLeft size={18} />} tone="income" delta={delta(d.now.income, d.prev.income)} loading={loading} />
        <Stat label="Expenses this month" value={d.now.expense} icon={<ArrowUpRight size={18} />} tone="expense" delta={delta(d.now.expense, d.prev.expense)} invertDelta loading={loading} />
        <Stat
          label="Saved this month"
          value={d.now.net}
          icon={<PiggyBank size={18} />}
          tone="brand"
          hint={savingsRate === null ? "No income yet" : `${savingsRate}% of income`}
          loading={loading}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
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

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-muted">
      <span className="size-2.5 rounded-sm" style={{ background: color }} /> {label}
    </span>
  );
}

function Stat({
  label, value, icon, tone, hint, delta, invertDelta, loading,
}: {
  label: string; value: number; icon: React.ReactNode; tone: "brand" | "income" | "expense";
  hint?: string; delta?: number | null; invertDelta?: boolean; loading: boolean;
}) {
  const toneCls = { brand: "bg-brand-soft text-brand", income: "bg-income-soft text-income-ink", expense: "bg-expense-soft text-expense" }[tone];
  const good = delta != null && (invertDelta ? delta <= 0 : delta >= 0);
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3">
        <div className={`flex size-9 items-center justify-center rounded-[10px] ${toneCls}`}>{icon}</div>
        <div className="text-[13px] font-medium text-muted">{label}</div>
      </div>
      <div className={`mt-4 text-[22px] font-bold tabular ${value < 0 ? "text-expense" : ""}`}>{loading ? "…" : formatIRT(value)}</div>
      <div className="mt-1 text-xs text-muted">
        {delta != null ? (
          <>
            <span className={`font-semibold ${good ? "text-income-ink" : "text-expense"}`}>
              {delta > 0 ? "+" : ""}{delta}%
            </span>{" "}
            vs last month
          </>
        ) : (
          hint ?? "No data last month"
        )}
      </div>
    </div>
  );
}
