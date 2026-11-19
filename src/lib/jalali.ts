import { toJalaali, toGregorian, jalaaliMonthLength } from "jalaali-js";

export const JALALI_MONTHS = [
  "Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar",
  "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand",
];
export const JALALI_MONTHS_SHORT = [
  "Far", "Ord", "Kho", "Tir", "Mor", "Sha", "Meh", "Aba", "Aza", "Dey", "Bah", "Esf",
];

export interface JDate { jy: number; jm: number; jd: number }

function parseIso(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return { y, m, d };
}

export function isoToJalali(iso: string): JDate {
  const { y, m, d } = parseIso(iso);
  return toJalaali(y, m, d);
}

export function jalaliToIso({ jy, jm, jd }: JDate): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return `${gy}-${String(gm).padStart(2, "0")}-${String(gd).padStart(2, "0")}`;
}

export function todayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}

export function shiftDate(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekStart(iso: string): string {
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return shiftDate(iso, -((day + 1) % 7));
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || !date.toISOString().startsWith(value)) return false;
  try {
    isoToJalali(value);
    return true;
  } catch {
    return false;
  }
}

/** Current local time as "HH:MM". */
export function nowTime(): string {
  const n = new Date();
  return `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
}

/** Orders entries by date, then time of day (unknown time first), then creation. */
export function compareEntries(
  a: { occurred_on: string; occurred_time: string | null; created_at: string },
  b: { occurred_on: string; occurred_time: string | null; created_at: string },
): number {
  return (
    a.occurred_on.localeCompare(b.occurred_on) ||
    (a.occurred_time ?? "").localeCompare(b.occurred_time ?? "") ||
    a.created_at.localeCompare(b.created_at)
  );
}

export function monthLength(jy: number, jm: number) {
  return jalaaliMonthLength(jy, jm);
}

/** "9 Aban 1405" */
export function formatJalali(iso: string, short = false): string {
  const { jy, jm, jd } = isoToJalali(iso);
  if (short) return `${jd} ${JALALI_MONTHS_SHORT[jm - 1]}`;
  return `${jd} ${JALALI_MONTHS[jm - 1]} ${jy}`;
}

/** Sortable key for a Jalali month, e.g. 140508. */
export function monthKey(iso: string): number {
  const { jy, jm } = isoToJalali(iso);
  return jy * 100 + jm;
}

export function monthKeyLabel(key: number, short = false): string {
  const jy = Math.floor(key / 100);
  const jm = key % 100;
  return short ? JALALI_MONTHS_SHORT[jm - 1] : `${JALALI_MONTHS[jm - 1]} ${jy}`;
}

export function shiftMonthKey(key: number, delta: number): number {
  let jy = Math.floor(key / 100);
  let jm = (key % 100) + delta;
  while (jm < 1) { jm += 12; jy -= 1; }
  while (jm > 12) { jm -= 12; jy += 1; }
  return jy * 100 + jm;
}

/** First and last Gregorian ISO dates of a Jalali month key. */
export function monthRange(key: number): [string, string] {
  const jy = Math.floor(key / 100);
  const jm = key % 100;
  return [jalaliToIso({ jy, jm, jd: 1 }), jalaliToIso({ jy, jm, jd: monthLength(jy, jm) })];
}
