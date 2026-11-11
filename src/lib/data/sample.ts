import type { Entry, Tag } from "../types";
import { todayIso } from "../jalali";

/** Six months of believable sample data for local mode. */
export function sampleData(): { entries: Entry[]; tags: Tag[] } {
  const c = new Date().toISOString();
  const T = (name: string, color: string): Tag => ({ id: crypto.randomUUID(), name, color, created_at: c });
  const tags = {
    food: T("food", "#F79009"), rent: T("rent", "#4F46E5"), home: T("home", "#667085"),
    salary: T("salary", "#12B76A"), freelance: T("freelance", "#0F766E"), transport: T("transport", "#2E90FA"),
    bills: T("bills", "#CA8504"), fun: T("fun", "#DD2590"), health: T("health", "#E5484D"), gifts: T("gifts", "#7A5AF8"),
  };
  const entries: Entry[] = [];
  const today = new Date(todayIso() + "T12:00:00");
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const add = (daysAgo: number, kind: Entry["kind"], amount: number, title: string, t: Tag[], note: string | null = null, excluded = false) => {
    const d = new Date(today);
    d.setDate(d.getDate() - daysAgo);
    const n = entries.length;
    const occurred_time = `${String(8 + ((n * 7) % 14)).padStart(2, "0")}:${String((n * 17) % 60).padStart(2, "0")}`;
    entries.push({ id: crypto.randomUUID(), kind, amount, title, note, occurred_on: iso(d), occurred_time, excluded, created_at: c, tag_ids: t.map((x) => x.id) });
  };
  for (let m = 0; m < 6; m++) {
    const base = m * 30;
    add(base + 1, "income", 42_000_000, "Monthly salary", [tags.salary]);
    add(base + 2, "expense", 12_000_000, "Apartment rent", [tags.rent, tags.home]);
    if (m % 2 === 0) add(base + 8, "income", 4_000_000 + Math.round(rnd() * 6) * 500_000, "Logo design project", [tags.freelance]);
    add(base + 5, "expense", 1_200_000 + Math.round(rnd() * 8) * 100_000, "Electricity and gas", [tags.bills, tags.home]);
    add(base + 6, "expense", 450_000, "Mobile internet", [tags.bills]);
    for (let i = 0; i < 6; i++) add(base + Math.floor(rnd() * 28), "expense", 300_000 + Math.round(rnd() * 20) * 50_000, ["Groceries", "Lunch out", "Bakery", "Fruit market"][i % 4], [tags.food]);
    for (let i = 0; i < 4; i++) add(base + Math.floor(rnd() * 28), "expense", 150_000 + Math.round(rnd() * 10) * 30_000, ["Snapp ride", "Metro card top-up"][i % 2], [tags.transport]);
    add(base + 12, "expense", 800_000 + Math.round(rnd() * 10) * 100_000, ["Cinema", "Concert tickets", "Board game café"][m % 3], [tags.fun]);
    if (m % 3 === 1) add(base + 15, "expense", 1_850_000, "Dentist visit", [tags.health], "Cleaning and check-up");
  }
  add(70, "expense", 2_500_000, "Birthday gift for Sara", [tags.gifts]);
  // Not real income/spending: money lent out and paid back, so it's excluded from stats.
  add(3, "expense", 5_000_000, "Lent to Ali", [], "Debt, he pays it back next month", true);
  add(20, "income", 5_000_000, "Ali paid back", [], null, true);
  return { entries, tags: Object.values(tags) };
}
