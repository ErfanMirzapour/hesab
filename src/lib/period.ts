import { JALALI_MONTHS, JALALI_MONTHS_SHORT, formatJalali, isoToJalali, jalaliToIso, monthLength, shiftDate, weekStart } from "./jalali";
import type { Entry, Kind } from "./types";

export type PeriodKind = "day" | "week" | "month" | "season" | "year" | "custom";
export type CalendarKind = Exclude<PeriodKind, "custom">;
export interface DateRange { start: string; end: string }
export interface Period extends DateRange { kind: PeriodKind }

export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
const SEASONS_SHORT = ["Spr", "Sum", "Aut", "Win"];
/** Saturday-first, matching `weekStart`. */
export const WEEKDAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
export const WEEKDAYS_SHORT = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];

export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

export function rangeLength({ start, end }: DateRange) {
  return daysBetween(start, end) + 1;
}

/** 0 = Saturday … 6 = Friday. */
export function weekdayIndex(iso: string) {
  return (new Date(`${iso}T00:00:00Z`).getUTCDay() + 1) % 7;
}

export function periodContaining(kind: CalendarKind, iso: string): Period {
  if (kind === "day") return { kind, start: iso, end: iso };
  if (kind === "week") {
    const start = weekStart(iso);
    return { kind, start, end: shiftDate(start, 6) };
  }
  const { jy, jm } = isoToJalali(iso);
  const first = kind === "month" ? jm : kind === "season" ? jm - ((jm - 1) % 3) : 1;
  const last = kind === "month" ? jm : kind === "season" ? first + 2 : 12;
  return { kind, start: jalaliToIso({ jy, jm: first, jd: 1 }), end: jalaliToIso({ jy, jm: last, jd: monthLength(jy, last) }) };
}

export function customPeriod(start: string, end: string): Period {
  return start <= end ? { kind: "custom", start, end } : { kind: "custom", start: end, end: start };
}

/** The period `steps` periods away (negative = earlier). Custom ranges move by their own length. */
export function shiftPeriod(period: Period, steps: number): Period {
  if (period.kind === "custom") {
    const days = rangeLength(period) * steps;
    return { kind: "custom", start: shiftDate(period.start, days), end: shiftDate(period.end, days) };
  }
  let p = period;
  for (let i = 0; i < Math.abs(steps); i++) {
    p = periodContaining(period.kind as CalendarKind, steps < 0 ? shiftDate(p.start, -1) : shiftDate(p.end, 1));
  }
  return p;
}

export function samePeriod(a: Period, b: Period) {
  return a.kind === b.kind && a.start === b.start && a.end === b.end;
}

export function periodLabel(p: Period): string {
  const { jy, jm } = isoToJalali(p.start);
  switch (p.kind) {
    case "day":
      return `${WEEKDAYS[weekdayIndex(p.start)]}, ${formatJalali(p.start)}`;
    case "month":
      return `${JALALI_MONTHS[jm - 1]} ${jy}`;
    case "season":
      return `${SEASONS[Math.floor((jm - 1) / 3)]} ${jy}`;
    case "year":
      return String(jy);
    default:
      return rangeText(p);
  }
}

/** Compact label for chart axes. */
export function periodShortLabel(p: Period): string {
  const { jy, jm } = isoToJalali(p.start);
  switch (p.kind) {
    case "day":
      return `${WEEKDAYS_SHORT[weekdayIndex(p.start)]} ${isoToJalali(p.start).jd}`;
    case "week":
      return formatJalali(p.start, true);
    case "month":
      return JALALI_MONTHS_SHORT[jm - 1];
    case "season":
      return `${SEASONS_SHORT[Math.floor((jm - 1) / 3)]} ${String(jy).slice(2)}`;
    case "year":
      return String(jy);
    default:
      return formatJalali(p.start, true);
  }
}

export function rangeText({ start, end }: DateRange) {
  if (start === end) return formatJalali(start);
  const a = isoToJalali(start);
  const b = isoToJalali(end);
  if (a.jy === b.jy && a.jm === b.jm) return `${a.jd} – ${formatJalali(end)}`;
  if (a.jy === b.jy) return `${formatJalali(start, true)} – ${formatJalali(end)}`;
  return `${formatJalali(start)} – ${formatJalali(end)}`;
}

const NOUN: Record<CalendarKind, string> = { day: "day", week: "week", month: "month", season: "season", year: "year" };

/** "This month", "Last week", "Today"… or null when the period is further away. */
export function relativeName(p: Period, today: string): string | null {
  if (p.kind === "custom") return null;
  const now = periodContaining(p.kind, today);
  if (samePeriod(p, now)) return p.kind === "day" ? "Today" : `This ${NOUN[p.kind]}`;
  if (samePeriod(p, shiftPeriod(now, -1))) return p.kind === "day" ? "Yesterday" : `Last ${NOUN[p.kind]}`;
  return null;
}

/** "last month", "the previous 14 days"… — what the comparison is against. */
export function previousName(p: Period, partial: boolean): string {
  if (p.kind === "custom") return `the previous ${rangeLength(p)} days`;
  if (p.kind === "day") return "the day before";
  return partial ? `the same days last ${NOUN[p.kind]}` : `the ${NOUN[p.kind]} before`;
}

export interface PeriodWindow {
  /** The selected period clipped to today. Null when it hasn't started yet. */
  elapsed: DateRange | null;
  /** Part of `elapsed` compared against `previous` (equal lengths). */
  comparable: DateRange | null;
  previous: DateRange | null;
  /** The whole period before this one. */
  previousPeriod: Period;
  isCurrent: boolean;
  /** True when only the first days of the previous period are compared. */
  partial: boolean;
  elapsedDays: number;
  totalDays: number;
}

export function periodWindow(p: Period, today: string): PeriodWindow {
  const previousPeriod = shiftPeriod(p, -1);
  const totalDays = rangeLength(p);
  const isCurrent = p.start <= today && today <= p.end;
  if (p.start > today) {
    return { elapsed: null, comparable: null, previous: null, previousPeriod, isCurrent, partial: false, elapsedDays: 0, totalDays };
  }
  const elapsed = { start: p.start, end: isCurrent ? today : p.end };
  const elapsedDays = rangeLength(elapsed);
  if (!isCurrent) {
    return { elapsed, comparable: elapsed, previous: previousPeriod, previousPeriod, isCurrent, partial: false, elapsedDays, totalDays };
  }
  const n = Math.min(elapsedDays, rangeLength(previousPeriod));
  return {
    elapsed,
    comparable: { start: p.start, end: shiftDate(p.start, n - 1) },
    previous: { start: previousPeriod.start, end: shiftDate(previousPeriod.start, n - 1) },
    previousPeriod,
    isCurrent,
    partial: n < rangeLength(previousPeriod),
    elapsedDays,
    totalDays,
  };
}

/* ---------- aggregation ---------- */

export function inRange<T extends { occurred_on: string }>(entries: T[], range: DateRange | null): T[] {
  if (!range) return [];
  return entries.filter((e) => e.occurred_on >= range.start && e.occurred_on <= range.end);
}

const signed = (e: Entry) => (e.kind === "income" ? e.amount : -e.amount);

function dailyTotals(entries: Entry[], kind: Kind) {
  const map = new Map<string, number>();
  for (const e of entries) {
    if (e.excluded || e.kind !== kind) continue;
    map.set(e.occurred_on, (map.get(e.occurred_on) ?? 0) + e.amount);
  }
  return map;
}

export type Grain = "hour" | "day" | "week" | "month";

export function grainFor(range: DateRange): Grain {
  const n = rangeLength(range);
  return n === 1 ? "hour" : n <= 45 ? "day" : n <= 200 ? "week" : "month";
}

export interface Bucket extends DateRange {
  label: string;
  detail: string;
  income: number;
  expense: number;
  /** Lies entirely after today. */
  future: boolean;
}

/** Splits `p` into hour / day / week / month buckets with income and expense totals. */
export function periodBuckets(entries: Entry[], p: DateRange, today: string): { grain: Grain; buckets: Bucket[]; untimed: number } {
  const grain = grainFor(p);
  if (grain === "hour") {
    const buckets: Bucket[] = Array.from({ length: 24 }, (_, h) => ({
      start: p.start, end: p.end, label: String(h).padStart(2, "0"), detail: `${String(h).padStart(2, "0")}:00 – ${String(h).padStart(2, "0")}:59`, income: 0, expense: 0, future: p.start > today,
    }));
    let untimed = 0;
    for (const e of entries) {
      if (e.excluded || e.occurred_on !== p.start) continue;
      if (!e.occurred_time) { untimed += e.kind === "expense" ? 1 : 0; continue; }
      buckets[Number(e.occurred_time.slice(0, 2))][e.kind] += e.amount;
    }
    return { grain, buckets, untimed };
  }
  const buckets: Bucket[] = [];
  let cursor = p.start;
  while (cursor <= p.end) {
    let end: string;
    if (grain === "day") end = cursor;
    else if (grain === "week") end = shiftDate(weekStart(cursor), 6);
    else end = periodContaining("month", cursor).end;
    if (end > p.end) end = p.end;
    const label = grain === "month" ? JALALI_MONTHS_SHORT[isoToJalali(cursor).jm - 1] : grain === "day" && rangeLength(p) <= 7 ? `${WEEKDAYS_SHORT[weekdayIndex(cursor)]} ${isoToJalali(cursor).jd}` : formatJalali(cursor, true);
    const detail = grain === "month" ? periodLabel(periodContaining("month", cursor)) : grain === "day" ? `${WEEKDAYS[weekdayIndex(cursor)]}, ${formatJalali(cursor)}` : rangeText({ start: cursor, end });
    buckets.push({ start: cursor, end, label, detail, income: 0, expense: 0, future: cursor > today });
    cursor = shiftDate(end, 1);
  }
  for (const e of entries) {
    if (e.excluded || e.occurred_on < p.start || e.occurred_on > p.end) continue;
    // Buckets are sorted and contiguous; a linear scan is fine for ≤ 45 buckets.
    const bucket = buckets.find((b) => e.occurred_on >= b.start && e.occurred_on <= b.end);
    if (bucket) bucket[e.kind] += e.amount;
  }
  return { grain, buckets, untimed: 0 };
}

export interface PacePoint {
  day: number;
  date: string;
  current: number | null;
  previous: number | null;
  projected: number | null;
}

/**
 * Cumulative spending by day of the period, against the previous period aligned by day number.
 * While the period is running, a straight-line projection at the current daily average is added.
 */
export function paceSeries(entries: Entry[], p: Period, today: string): PacePoint[] {
  const win = periodWindow(p, today);
  const daily = dailyTotals(entries, "expense");
  const prevLen = rangeLength(win.previousPeriod);
  const days = Math.max(win.totalDays, 1);
  const points: PacePoint[] = [];
  let cur = 0;
  let prev = 0;
  const elapsed = win.elapsedDays;
  for (let i = 0; i < days; i++) {
    const date = shiftDate(p.start, i);
    cur += daily.get(date) ?? 0;
    if (i < prevLen) prev += daily.get(shiftDate(win.previousPeriod.start, i)) ?? 0;
    points.push({ day: i + 1, date, current: i < elapsed ? cur : null, previous: i < prevLen ? prev : null, projected: null });
  }
  if (win.isCurrent && elapsed >= 3 && elapsed < days) {
    const soFar = points[elapsed - 1].current ?? 0;
    const perDay = soFar / elapsed;
    for (let i = elapsed - 1; i < days; i++) points[i].projected = Math.round(soFar + perDay * (i - (elapsed - 1)));
  }
  return points;
}

/** Totals per tag for one kind. Multi-tag entries are split evenly; untagged goes to null. */
export function byTag(entries: Entry[], kind: Kind) {
  const map = new Map<string | null, number>();
  for (const e of entries) {
    if (e.kind !== kind || e.excluded) continue;
    const ids = e.tag_ids.length ? e.tag_ids : [null];
    for (const id of ids) map.set(id, (map.get(id) ?? 0) + e.amount / ids.length);
  }
  return map;
}

export interface TagRow { tagId: string | null; amount: number; previous: number }

export function tagComparison(current: Entry[], previous: Entry[], kind: Kind): TagRow[] {
  const now = byTag(current, kind);
  const before = byTag(previous, kind);
  const ids = new Set([...now.keys(), ...before.keys()]);
  return [...ids]
    .map((tagId) => ({ tagId, amount: Math.round(now.get(tagId) ?? 0), previous: Math.round(before.get(tagId) ?? 0) }))
    .filter((r) => r.amount > 0 || r.previous > 0)
    .sort((a, b) => b.amount - a.amount || b.previous - a.previous);
}

/** Income, expense and net for the `count` periods ending with `p`, oldest first. */
export function periodHistory(entries: Entry[], p: Period, count: number, today: string) {
  return Array.from({ length: count }, (_, i) => shiftPeriod(p, i - (count - 1))).map((period) => {
    let income = 0;
    let expense = 0;
    for (const e of entries) {
      if (e.excluded || e.occurred_on < period.start || e.occurred_on > period.end || e.occurred_on > today) continue;
      if (e.kind === "income") income += e.amount;
      else expense += e.amount;
    }
    return { period, label: periodShortLabel(period), detail: periodLabel(period), income, expense, net: income - expense, future: period.start > today };
  });
}

/**
 * Estimated end-of-day balance for each day of `range` (up to today), worked backwards from the
 * current balance: balance(d) = balance now − everything recorded after d.
 */
export function balanceSeries(entries: Entry[], balanceNow: number, range: DateRange, today: string) {
  const end = range.end < today ? range.end : today;
  if (range.start > end) return [];
  const after = new Map<string, number>();
  let latest = 0;
  for (const e of entries) {
    if (e.excluded) continue;
    if (e.occurred_on > end) latest += signed(e);
    else after.set(e.occurred_on, (after.get(e.occurred_on) ?? 0) + signed(e));
  }
  const points: { date: string; balance: number }[] = [];
  let balance = balanceNow - latest;
  for (let d = end; d >= range.start; d = shiftDate(d, -1)) {
    points.push({ date: d, balance });
    balance -= after.get(d) ?? 0;
  }
  return points.reverse();
}

/** Average spending per weekday (Saturday first) over `range`. */
export function weekdayAverages(entries: Entry[], range: DateRange) {
  const totals = Array(7).fill(0) as number[];
  const counts = Array(7).fill(0) as number[];
  for (let d = range.start; d <= range.end; d = shiftDate(d, 1)) counts[weekdayIndex(d)]++;
  for (const e of entries) {
    if (e.excluded || e.kind !== "expense" || e.occurred_on < range.start || e.occurred_on > range.end) continue;
    totals[weekdayIndex(e.occurred_on)] += e.amount;
  }
  return WEEKDAYS_SHORT.map((label, i) => ({ label, detail: WEEKDAYS[i], average: counts[i] ? totals[i] / counts[i] : 0, days: counts[i] }));
}

export interface SpendingFacts {
  perDay: number;
  noSpendDays: number;
  count: number;
  busiest: { date: string; amount: number } | null;
}

export function spendingFacts(entries: Entry[], range: DateRange | null): SpendingFacts {
  if (!range) return { perDay: 0, noSpendDays: 0, count: 0, busiest: null };
  const daily = dailyTotals(inRange(entries, range), "expense");
  let busiest: SpendingFacts["busiest"] = null;
  let total = 0;
  for (const [date, amount] of daily) {
    total += amount;
    if (!busiest || amount > busiest.amount) busiest = { date, amount };
  }
  const days = rangeLength(range);
  return {
    perDay: total / days,
    noSpendDays: days - daily.size,
    count: inRange(entries, range).filter((e) => e.kind === "expense" && !e.excluded).length,
    busiest,
  };
}
