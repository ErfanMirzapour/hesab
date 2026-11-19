import type { Entry, Kind } from "./types";

const nf = new Intl.NumberFormat("en-US");

export function formatEntryTitle({ title, kind }: Pick<Entry, "title" | "kind">): string {
  return title ?? (kind === "income" ? "Income" : "Expense");
}

/** "1,850,000 IRT" */
export function formatIRT(n: number): string {
  return `${nf.format(Math.round(n))} IRT`;
}

/** "+ 1,850,000 IRT" / "- 1,850,000 IRT" */
export function formatSigned(n: number, kind: Kind): string {
  return `${kind === "income" ? "+" : "-"} ${formatIRT(n)}`;
}

export function formatNumber(n: number): string {
  return nf.format(Math.round(n));
}

/** "1.8M" style for chart axes. */
export function formatCompact(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e9) return `${+(n / 1e9).toFixed(1)}B`;
  if (a >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (a >= 1e3) return `${+(n / 1e3).toFixed(0)}K`;
  return String(n);
}

/** Accepts "1,850,000", "۱۸۵۰۰۰۰" or "1850000" and returns a whole number, or NaN. */
export function parseAmount(s: string): number {
  const western = s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[,\s٬،]/g, "");
  if (!/^\d+$/.test(western)) return NaN;
  return Number(western);
}
