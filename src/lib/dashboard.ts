import { isoToJalali, monthKey, monthRange, shiftDate, shiftMonthKey, weekStart } from "./jalali";
import { spendingByTag } from "./stats";
import type { Entry } from "./types";

export type SpendingPeriod = "week" | "month" | "eightWeeks";

export type DateRange = { start: string; end: string };
export type SpendingBucket = DateRange & { expense: number };

export function spendingRanges(today: string, period: SpendingPeriod) {
  if (period === "month") {
    const month = monthKey(today);
    const [start] = monthRange(month);
    const [previousStart, previousEnd] = monthRange(shiftMonthKey(month, -1));
    const elapsed = isoToJalali(today).jd - 1;
    const previousCutoff = shiftDate(previousStart, elapsed);
    const previousIsShorter = previousEnd < previousCutoff;
    return {
      current: { start, end: today },
      comparison: { start, end: previousIsShorter ? shiftDate(start, isoToJalali(previousEnd).jd - 1) : today },
      previous: { start: previousStart, end: previousIsShorter ? previousEnd : previousCutoff },
    };
  }

  const weeks = period === "week" ? 1 : 8;
  const start = shiftDate(weekStart(today), (1 - weeks) * 7);
  const current = { start, end: today };
  return {
    current,
    comparison: current,
    previous: { start: shiftDate(start, -weeks * 7), end: shiftDate(today, -weeks * 7) },
  };
}

export function inDateRange(entries: Entry[], range: DateRange) {
  return entries.filter((entry) => entry.occurred_on >= range.start && entry.occurred_on <= range.end);
}

export function spendingBuckets(entries: Entry[], range: DateRange, weekly: boolean): SpendingBucket[] {
  const step = weekly ? 7 : 1;
  const buckets = new Map<string, SpendingBucket>();
  for (let start = range.start; start <= range.end; start = shiftDate(start, step)) {
    const end = shiftDate(start, step - 1);
    buckets.set(start, { start, end: end < range.end ? end : range.end, expense: 0 });
  }
  for (const entry of entries) {
    if (entry.kind !== "expense" || entry.excluded || entry.occurred_on < range.start || entry.occurred_on > range.end) continue;
    const bucket = buckets.get(weekly ? weekStart(entry.occurred_on) : entry.occurred_on);
    if (bucket) bucket.expense += entry.amount;
  }
  return [...buckets.values()];
}

export function spendingIncreases(current: Entry[], previous: Entry[]) {
  const before = new Map(spendingByTag(previous).map(({ tagId, amount }) => [tagId, amount]));
  return spendingByTag(current)
    .map(({ tagId, amount }) => ({ tagId, increase: Math.round(amount - (before.get(tagId) ?? 0)) }))
    .filter(({ increase }) => increase > 0)
    .sort((a, b) => b.increase - a.increase)
    .slice(0, 3);
}
