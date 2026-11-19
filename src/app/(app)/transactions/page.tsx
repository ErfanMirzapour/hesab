"use client";

import { PageHeader } from "@/components/AppShell";
import { EntryModal } from "@/components/EntryModal";
import { Amount, DateTime, ExcludedBadge, KindIcon, RowActions } from "@/components/EntryRow";
import { JalaliDateField } from "@/components/JalaliDateField";
import { ConfirmDialog } from "@/components/Modal";
import { TagChip } from "@/components/TagChip";
import { formatEntryTitle, formatIRT } from "@/lib/format";
import { compareEntries, isIsoDate, monthKey, monthKeyLabel, monthRange, shiftMonthKey } from "@/lib/jalali";
import { counted, currentMonthKey, totals } from "@/lib/stats";
import { useStore } from "@/lib/store";
import type { Entry, Kind } from "@/lib/types";
import { ArrowDown, ArrowUp, Plus, Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";

type Period = "all" | "this" | "last" | "3m" | "6m" | "year" | "month" | "custom";
type Counting = "all" | "counted" | "excluded";
type SortKey = "date" | "amount" | "title";
const PERIODS: [Period, string][] = [
  ["all", "All time"], ["this", "This month"], ["last", "Last month"], ["3m", "Last 3 months"], ["6m", "Last 6 months"], ["year", "This year"], ["month", "Specific month"], ["custom", "Custom date range"],
];

function inPeriod(iso: string, p: Exclude<Period, "month" | "custom">, cur: number) {
  if (p === "all") return true;
  const k = monthKey(iso);
  if (p === "this") return k === cur;
  if (p === "last") return k === shiftMonthKey(cur, -1);
  if (p === "3m") return k >= shiftMonthKey(cur, -2) && k <= cur;
  if (p === "6m") return k >= shiftMonthKey(cur, -5) && k <= cur;
  return Math.floor(k / 100) === Math.floor(cur / 100);
}

export default function TransactionsPage() {
  return (
    <Suspense>
      <TransactionFilters />
    </Suspense>
  );
}

function TransactionFilters() {
  const params = useSearchParams();
  const from = params.get("from");
  const to = params.get("to");
  const range: [string, string] | null = from && to && from <= to && isIsoDate(from) && isIsoDate(to) ? [from, to] : null;
  const kind = params.get("kind");
  return (
    <Transactions
      key={params.toString()}
      initialTag={params.get("tag")}
      initialKind={kind === "expense" || kind === "income" ? kind : "all"}
      initialCounting={params.get("counting") === "counted" ? "counted" : "all"}
      initialRange={range}
    />
  );
}

function Transactions({ initialTag, initialKind, initialCounting, initialRange }: {
  initialTag: string | null;
  initialKind: Kind | "all";
  initialCounting: Counting;
  initialRange: [string, string] | null;
}) {
  const { entries, tags, tagById, loading, openAdd, deleteEntry, includeExcluded } = useStore();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState(initialKind);
  const [tagFilter, setTagFilter] = useState<string[]>(initialTag ? [initialTag] : []);
  const [period, setPeriod] = useState<Period>(initialRange ? "custom" : "all");
  const [counting, setCounting] = useState(initialCounting);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "date", dir: -1 });
  const [limit, setLimit] = useState(50);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const cur = currentMonthKey();
  const [month, setMonth] = useState(cur);
  const [[from, to], setRange] = useState(() => initialRange ?? monthRange(cur));
  const invalidRange = period === "custom" && from > to;
  const monthOptions = useMemo(
    () => [...new Set([cur, ...entries.map((entry) => monthKey(entry.occurred_on))])].sort((a, b) => b - a),
    [entries, cur],
  );

  const minYear = Math.floor(monthOptions[monthOptions.length - 1] / 100);
  const maxYear = Math.floor(monthOptions[0] / 100);

  const rows = useMemo(() => {
    if (invalidRange) return [];
    const matchesPeriod = (date: string) => {
      if (period === "month") return monthKey(date) === month;
      if (period === "custom") return date >= from && date <= to;
      return inPeriod(date, period, cur);
    };
    const needle = q.trim().toLowerCase();
    const out = entries.filter(
      (e) =>
        (kind === "all" || e.kind === kind) &&
        (counting === "all" || (counting === "excluded") === e.excluded) &&
        (tagFilter.length === 0 || tagFilter.some((tag) => tag === "untagged" ? e.tag_ids.length === 0 : e.tag_ids.includes(tag))) &&
        matchesPeriod(e.occurred_on) &&
        (!needle ||
          e.title?.toLowerCase().includes(needle) ||
          e.tag_ids.some((id) => tagById.get(id)?.name.toLowerCase().includes(needle))),
    );
    const cmp: Record<SortKey, (a: Entry, b: Entry) => number> = {
      date: compareEntries,
      amount: (a, b) => a.amount - b.amount,
      title: (a, b) => (a.title ?? "").localeCompare(b.title ?? ""),
    };
    return out.sort((a, b) => cmp[sort.key](a, b) * sort.dir);
  }, [entries, q, kind, counting, tagFilter, period, month, from, to, invalidRange, sort, cur, tagById]);

  const t = totals(counted(rows, includeExcluded));
  const filtered = q || kind !== "all" || counting !== "all" || tagFilter.length || period !== "all";
  const excludedCount = rows.filter((e) => e.excluded).length;
  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: key === "title" ? 1 : -1 }));

  return (
    <>
      <PageHeader title="Transactions" subtitle="Every income and expense, newest first.">
        <button className="btn-primary hidden lg:inline-flex" onClick={openAdd}>
          <Plus size={16} /> Add entry
        </button>
      </PageHeader>

      <search aria-label="Filter transactions" className="card mb-4 flex flex-col gap-3 p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <input className="field pl-9" type="search" aria-label="Search title or tag" placeholder="Search title or tag…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="flex rounded-[10px] bg-canvas p-1">
            {(["all", "income", "expense"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setKind(k)}
                aria-pressed={kind === k}
                className={`h-8 rounded-lg px-3 text-sm font-medium capitalize cursor-pointer ${kind === k ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {k === "all" ? "All" : k === "income" ? "Income" : "Expenses"}
              </button>
            ))}
          </div>

          <select className="field w-auto min-w-[150px]" value={counting} onChange={(e) => setCounting(e.target.value as Counting)} aria-label="Counting">
            <option value="all">Counted &amp; excluded</option>
            <option value="counted">Counted only</option>
            <option value="excluded">Excluded only</option>
          </select>
          <select
            className="field w-auto min-w-[150px]"
            aria-label="Sort"
            value={`${sort.key}:${sort.dir}`}
            onChange={(e) => {
              const [key, dir] = e.target.value.split(":");
              setSort({ key: key as SortKey, dir: Number(dir) as 1 | -1 });
            }}
          >
            <option value="date:-1">Newest first</option>
            <option value="date:1">Oldest first</option>
            <option value="amount:-1">Largest amount</option>
            <option value="amount:1">Smallest amount</option>
            <option value="title:1">Title A–Z</option>
          </select>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label" htmlFor="transaction-period">Date period</label>
            <select id="transaction-period" className="field" value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
              {PERIODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          {period === "month" && (
            <div>
              <label className="label" htmlFor="transaction-month">Jalali month</label>
              <select id="transaction-month" className="field" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                {monthOptions.map((key) => <option key={key} value={key}>{monthKeyLabel(key)}</option>)}
              </select>
            </div>
          )}
          {period === "custom" && (
            <>
              <fieldset className="w-full min-w-0 sm:w-auto">
                <legend className="label">From</legend>
                <JalaliDateField minYear={minYear} maxYear={maxYear} value={from} onChange={(date) => setRange([date, to])} />
              </fieldset>
              <fieldset className="w-full min-w-0 sm:w-auto">
                <legend className="label">To</legend>
                <JalaliDateField minYear={minYear} maxYear={maxYear} value={to} onChange={(date) => setRange([from, date])} />
              </fieldset>
            </>
          )}
        </div>
        {invalidRange && <p role="alert" className="text-sm text-expense">Choose an end date on or after the start date.</p>}
        {(tags.length > 0 || tagFilter.includes("untagged")) && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-muted">Tags</span>
            {tags.map((tag) => {
              const on = tagFilter.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  onClick={() => setTagFilter((f) => (on ? f.filter((x) => x !== tag.id) : [...f, tag.id]))}
                  className={`rounded-full transition cursor-pointer ${on ? "ring-2 ring-brand ring-offset-1" : "opacity-70 hover:opacity-100"}`}
                  aria-pressed={on}
                >
                  <TagChip tag={tag} size="sm" />
                </button>
              );
            })}
            {tagFilter.includes("untagged") && (
              <button
                type="button"
                onClick={() => setTagFilter((filter) => filter.filter((tag) => tag !== "untagged"))}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand ring-1 ring-brand"
                aria-label="Remove Untagged filter"
              >
                Untagged <X size={11} />
              </button>
            )}
          </div>
        )}
        {filtered ? (
          <button
            onClick={() => { setQ(""); setKind("all"); setCounting("all"); setTagFilter([]); setPeriod("all"); setMonth(cur); setRange(monthRange(cur)); }}
            className="self-end flex items-center gap-1 text-xs font-semibold text-brand cursor-pointer"
          >
            <X size={12} /> Clear filters
          </button>
        ) : null}
      </search>

      <div className="mb-3 flex flex-wrap gap-x-6 gap-y-1 px-1 text-sm">
        <span className="text-muted">
          {rows.length} {rows.length === 1 ? "entry" : "entries"}
          {excludedCount > 0 && ` · ${excludedCount} ${includeExcluded ? "excluded, included in the totals" : "not counted in the totals"}`}
        </span>
        <span>In <b className="tabular text-income-ink">{formatIRT(t.income)}</b></span>
        <span>Out <b className="tabular text-expense">{formatIRT(t.expense)}</b></span>
        <span>Net <b className={`tabular ${t.net < 0 ? "text-expense" : "text-ink"}`}>{formatIRT(t.net)}</b></span>
      </div>

      <div className="card overflow-hidden">
        <table className="hidden w-full text-sm md:table">
          <thead className="bg-subtle text-left text-xs font-semibold tracking-wide text-muted uppercase">
            <tr>
              <Th onClick={() => toggleSort("date")} active={sort.key === "date"} dir={sort.dir} className="w-[170px] pl-5">Date</Th>
              <Th onClick={() => toggleSort("title")} active={sort.key === "title"} dir={sort.dir}>Title</Th>
              <th className="px-3 py-3">Tags</th>
              <Th onClick={() => toggleSort("amount")} active={sort.key === "amount"} dir={sort.dir} className="text-right" right>Amount</Th>
              <th className="w-[90px] pr-5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.slice(0, limit).map((e) => (
              <tr key={e.id} className={`group hover:bg-subtle/70 ${e.excluded ? "opacity-60" : ""}`}>
                <td className="py-3 pl-5 whitespace-nowrap text-muted"><DateTime entry={e} /></td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-3">
                    <KindIcon kind={e.kind} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{formatEntryTitle(e.title)}</span>
                        {e.excluded && <ExcludedBadge />}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1">
                    {e.tag_ids.map((id) => {
                      const tg = tagById.get(id);
                      return tg ? <TagChip key={id} tag={tg} size="sm" /> : null;
                    })}
                  </div>
                </td>
                <td className="px-3 py-3 text-right"><Amount entry={e} /></td>
                <td className="py-3 pr-5">
                  <div className="flex justify-end opacity-60 group-hover:opacity-100">
                    <RowActions onEdit={() => setEditing(e)} onDelete={() => setDeleting(e)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="divide-y divide-line md:hidden">
          {rows.slice(0, limit).map((e) => (
            <li key={e.id}>
              <button onClick={() => setEditing(e)} className={`flex w-full items-start gap-3 px-4 py-3 text-left cursor-pointer ${e.excluded ? "opacity-60" : ""}`}>
                <KindIcon kind={e.kind} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1 truncate text-sm font-medium">{formatEntryTitle(e.title)}</div>
                    <Amount entry={e} className="text-sm" />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <DateTime entry={e} />
                    {e.excluded && <ExcludedBadge />}
                    {e.tag_ids.map((id) => {
                      const tg = tagById.get(id);
                      return tg ? <TagChip key={id} tag={tg} size="sm" /> : null;
                    })}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>

        {rows.length === 0 && !loading && !invalidRange && (
          <div className="px-5 py-12 text-center text-sm text-muted">
            {filtered ? "No entries match these filters." : "No entries yet."}
          </div>
        )}
        {rows.length > limit && (
          <div className="border-t border-line p-3 text-center">
            <button className="btn-ghost" onClick={() => setLimit((l) => l + 50)}>Show {Math.min(50, rows.length - limit)} more</button>
          </div>
        )}
      </div>

      <EntryModal open={!!editing} entry={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete this entry?"
        message={<>“{formatEntryTitle(deleting?.title ?? null)}” ({deleting && formatIRT(deleting.amount)}) will be removed. This can’t be undone.</>}
        onConfirm={async () => { if (deleting) await deleteEntry(deleting.id); }}
      />
    </>
  );
}

function Th({ children, onClick, active, dir, className = "", right }: { children: React.ReactNode; onClick: () => void; active: boolean; dir: 1 | -1; className?: string; right?: boolean }) {
  return (
    <th className={`px-3 py-3 ${className}`} aria-sort={active ? (dir === 1 ? "ascending" : "descending") : undefined}>
      <button onClick={onClick} className={`inline-flex items-center gap-1 uppercase cursor-pointer ${active ? "text-brand" : "hover:text-ink"} ${right ? "flex-row-reverse" : ""}`}>
        {children}
        {active && (dir === 1 ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
      </button>
    </th>
  );
}
