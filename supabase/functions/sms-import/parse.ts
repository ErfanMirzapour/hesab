// Parser for Blu bank transaction SMS. Pure, no dependencies, runs in Deno and Node.

export type ParsedSms = {
  kind: "income" | "expense";
  amountRial: number;
  amountToman: number;
  balanceRial: number | null;
  balanceToman: number | null;
  occurredAt: string; // ISO timestamp, UTC
  occurredOn: string; // Gregorian YYYY-MM-DD in Tehran time
  occurredTime: string | null; // "HH:MM" in Tehran time, null when the SMS has no time
  jalaliDate: string; // YYYY/MM/DD as sent
  title: string; // second line, e.g. "برداشت پول"
};

export type ParseResult = { ok: true; data: ParsedSms } | { ok: false; error: string };

const DIGITS: Record<string, string> = {};
"۰۱۲۳۴۵۶۷۸۹".split("").forEach((d, i) => (DIGITS[d] = String(i)));
"٠١٢٣٤٥٦٧٨٩".split("").forEach((d, i) => (DIGITS[d] = String(i)));

export function normalize(text: string): string {
  return text
    .replace(/[۰-۹٠-٩]/g, (d) => DIGITS[d])
    .replace(/[‌‎‏‪-‮⁦-⁩]/g, " ") // ZWNJ and bidi marks
    .replace(/\r\n?/g, "\n")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .trim();
}

const NUM = "(\\d{1,3}(?:[,٬]\\d{3})+|\\d+)";
const toInt = (s: string) => Number(s.replace(/[,٬]/g, ""));

// Jalali -> Gregorian (jalaali-js algorithm)
function div(a: number, b: number) { return ~~(a / b); }
function mod(a: number, b: number) { return a - ~~(a / b) * b; }
function jalCal(jy: number) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const bl = breaks.length, gy = jy + 621;
  let leapJ = -14, jp = breaks[0], jm = 0, jump = 0, n = 0;
  for (let i = 1; i < bl; i++) {
    jm = breaks[i]; jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  return { gy, march };
}
function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}
function d2g(jdn: number) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}
export function toGregorian(jy: number, jm: number, jd: number) {
  const r = jalCal(jy);
  const jdn = g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  return d2g(jdn);
}

const pad = (n: number) => String(n).padStart(2, "0");

export function parseBluSms(raw: string): ParseResult {
  const text = normalize(raw);
  if (!text) return { ok: false, error: "empty message" };
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  let kind: "income" | "expense" | null = null;
  if (/برداشت|پرید|خرید|کسر/.test(text)) kind = "expense";
  if (/واریز|نشست/.test(text)) kind = kind ? null : "income";
  if (!kind) return { ok: false, error: "could not tell if income or expense" };

  const balLine = lines.find((l) => l.includes("موجودی"));
  const amountLine = lines.find((l) => !l.includes("موجودی") && new RegExp(NUM + "\\s*ریال").test(l));
  if (!amountLine) return { ok: false, error: "amount not found" };
  const amountRial = toInt(amountLine.match(new RegExp(NUM + "\\s*ریال"))![1]);
  if (!amountRial) return { ok: false, error: "amount is zero" };

  let balanceRial: number | null = null;
  if (balLine) {
    const m = balLine.match(new RegExp("(-?)\\s*" + NUM));
    if (m) balanceRial = toInt(m[2]) * (m[1] ? -1 : 1);
  }

  const dm = text.match(/(1[34]\d\d)[./\-](\d{1,2})[./\-](\d{1,2})/);
  if (!dm) return { ok: false, error: "date not found" };
  const [jy, jm, jd] = [Number(dm[1]), Number(dm[2]), Number(dm[3])];
  if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return { ok: false, error: "invalid date" };
  const tm = text.match(/(?:^|\s)(\d{1,2}):(\d{2})(?::\d{2})?(?:\s|$)/m);
  const hh = tm ? Number(tm[1]) : 12, mi = tm ? Number(tm[2]) : 0;
  if (hh > 23 || mi > 59) return { ok: false, error: "invalid time" };

  const g = toGregorian(jy, jm, jd);
  // Iran is UTC+03:30 all year (no DST since 2022).
  const utc = Date.UTC(g.gy, g.gm - 1, g.gd, hh, mi) - 3.5 * 3600 * 1000;

  return {
    ok: true,
    data: {
      kind,
      amountRial,
      amountToman: Math.round(amountRial / 10),
      balanceRial,
      balanceToman: balanceRial === null ? null : Math.round(balanceRial / 10),
      occurredAt: new Date(utc).toISOString(),
      occurredOn: `${g.gy}-${pad(g.gm)}-${pad(g.gd)}`,
      occurredTime: tm ? `${pad(hh)}:${pad(mi)}` : null,
      jalaliDate: `${jy}/${pad(jm)}/${pad(jd)}`,
      title: lines[1] && !/\d/.test(lines[1]) ? lines[1] : kind === "income" ? "واریز" : "برداشت",
    },
  };
}
