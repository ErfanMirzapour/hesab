import type { BalanceCheckpoint, Entry, Tag } from "./types";
import { monthKey, shiftMonthKey, todayIso } from "./jalali";

export function currentMonthKey() {
  return monthKey(todayIso());
}

/**
 * Entries as the aggregates below should see them. With `include` on, excluded entries
 * are treated as normal ones; otherwise the list is returned untouched.
 */
export function counted(entries: Entry[], include: boolean): Entry[] {
  return include ? entries.map((e) => (e.excluded ? { ...e, excluded: false } : e)) : entries;
}

/** Excluded entries are skipped by every aggregate in this file. */
export function totals(entries: Entry[]) {
  let income = 0;
  let expense = 0;
  for (const e of entries) {
    if (e.excluded) continue;
    if (e.kind === "income") income += e.amount;
    else expense += e.amount;
  }
  return { income, expense, net: income - expense };
}

export function currentBalance(entries: Entry[], checkpoint: BalanceCheckpoint | null, includeExcluded: boolean) {
  const since = checkpoint ? Date.parse(checkpoint.set_at) : -Infinity;
  let balance = checkpoint?.amount ?? 0;
  for (const entry of entries) {
    if (entry.excluded && !includeExcluded) continue;
    if (checkpoint && Date.parse(entry.created_at) <= since) continue;
    balance += entry.kind === "income" ? entry.amount : -entry.amount;
  }
  return balance;
}

export function inMonth(entries: Entry[], key: number) {
  return entries.filter((e) => monthKey(e.occurred_on) === key);
}

/** Last `n` Jalali months ending at `end`, oldest first. */
export function monthlySeries(entries: Entry[], n = 6, end = currentMonthKey()) {
  const keys = Array.from({ length: n }, (_, i) => shiftMonthKey(end, i - (n - 1)));
  const map = new Map(keys.map((k) => [k, { key: k, income: 0, expense: 0 }]));
  for (const e of entries) {
    if (e.excluded) continue;
    const row = map.get(monthKey(e.occurred_on));
    if (row) row[e.kind] += e.amount;
  }
  return keys.map((k) => map.get(k)!);
}

/** Expense total per tag. Split each expense evenly among its tags; untagged goes to null. */
export function spendingByTag(entries: Entry[]) {
  const map = new Map<string | null, number>();
  for (const e of entries) {
    if (e.kind !== "expense" || e.excluded) continue;
    const ids = e.tag_ids.length ? e.tag_ids : [null];
    for (const id of ids) map.set(id, (map.get(id) ?? 0) + e.amount / ids.length);
  }
  return [...map.entries()].map(([tagId, amount]) => ({ tagId, amount })).sort((a, b) => b.amount - a.amount);
}

export interface TagStats {
  tag: Tag;
  count: number;
  /** Signed: income minus expense for this tag in the current month. */
  monthNet: number;
  monthExpense: number;
  monthIncome: number;
  lastUsed: string | null;
  firstUsed: string | null;
  /** Average monthly expense over months since first use. */
  monthlyAverage: number;
}

export function tagStats(entries: Entry[], tags: Tag[]): TagStats[] {
  const cur = currentMonthKey();
  return tags.map((tag) => {
    const mine = entries.filter((e) => e.tag_ids.includes(tag.id));
    const month = inMonth(mine, cur);
    const t = totals(month);
    const dates = mine.map((e) => e.occurred_on).sort();
    const first = dates[0] ?? null;
    let monthsSpan = 1;
    const firstCounted = mine.filter((e) => !e.excluded).map((e) => e.occurred_on).sort()[0];
    if (firstCounted) {
      const fk = monthKey(firstCounted);
      monthsSpan = (Math.floor(cur / 100) - Math.floor(fk / 100)) * 12 + (cur % 100) - (fk % 100) + 1;
    }
    const allExpense = totals(mine).expense;
    return {
      tag,
      count: mine.length,
      monthNet: t.net,
      monthExpense: t.expense,
      monthIncome: t.income,
      lastUsed: dates.at(-1) ?? null,
      firstUsed: first,
      monthlyAverage: allExpense / Math.max(1, monthsSpan),
    };
  });
}
