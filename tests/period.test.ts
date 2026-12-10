import { test } from "node:test";
import assert from "node:assert/strict";
import { jalaliToIso } from "../src/lib/jalali";
import {
  balanceSeries, customPeriod, paceSeries, periodBuckets, periodContaining, periodHistory, periodLabel, periodWindow,
  relativeName, shiftPeriod, spendingFacts, tagComparison, weekdayAverages,
} from "../src/lib/period";
import type { Entry } from "../src/lib/types";

const j = (jy: number, jm: number, jd: number) => jalaliToIso({ jy, jm, jd });

function entry(occurred_on: string, amount: number, fields: Partial<Entry> = {}): Entry {
  return { id: `${occurred_on}-${amount}`, kind: "expense", title: null, amount, occurred_on, occurred_time: null, excluded: false, created_at: occurred_on, tag_ids: [], ...fields };
}

test("calendar periods follow Jalali weeks, months, seasons and years", () => {
  const today = j(1405, 9, 19);
  assert.deepEqual(periodContaining("week", today), { kind: "week", start: "2026-12-05", end: "2026-12-11" });
  assert.deepEqual(periodContaining("month", today), { kind: "month", start: j(1405, 9, 1), end: j(1405, 9, 30) });
  assert.deepEqual(periodContaining("season", today), { kind: "season", start: j(1405, 7, 1), end: j(1405, 9, 30) });
  assert.deepEqual(periodContaining("year", today), { kind: "year", start: j(1405, 1, 1), end: j(1405, 12, 29) });
  assert.equal(periodLabel(periodContaining("season", today)), "Autumn 1405");
  assert.equal(periodLabel(periodContaining("month", today)), "Azar 1405");
});

test("shifting moves by whole periods, and custom ranges by their length", () => {
  const month = periodContaining("month", j(1405, 1, 10));
  assert.deepEqual(shiftPeriod(month, -1), { kind: "month", start: j(1404, 12, 1), end: j(1404, 12, 29) });
  assert.deepEqual(shiftPeriod(month, 2), periodContaining("month", j(1405, 3, 1)));
  assert.deepEqual(shiftPeriod(customPeriod("2026-12-10", "2026-12-01"), -1), { kind: "custom", start: "2026-11-21", end: "2026-11-30" });
  const today = j(1405, 9, 19);
  assert.equal(relativeName(periodContaining("month", today), today), "This month");
  assert.equal(relativeName(shiftPeriod(periodContaining("week", today), -1), today), "Last week");
  assert.equal(relativeName(periodContaining("day", today), today), "Today");
});

test("a running period is compared with the same number of days of the previous one", () => {
  const today = j(1405, 1, 31);
  const win = periodWindow(periodContaining("month", today), today);
  assert.deepEqual(win.elapsed, { start: j(1405, 1, 1), end: today });
  assert.deepEqual(win.comparable, { start: j(1405, 1, 1), end: j(1405, 1, 29) });
  assert.deepEqual(win.previous, { start: j(1404, 12, 1), end: j(1404, 12, 29) });
  assert.equal(win.partial, false);

  const mid = periodWindow(periodContaining("month", j(1405, 9, 19)), j(1405, 9, 19));
  assert.deepEqual(mid.previous, { start: j(1405, 8, 1), end: j(1405, 8, 19) });
  assert.equal(mid.partial, true);

  const past = periodWindow(periodContaining("month", j(1405, 7, 5)), j(1405, 9, 19));
  assert.deepEqual(past.previous, periodContaining("month", j(1405, 6, 5)));
  assert.equal(periodWindow(periodContaining("month", j(1405, 10, 5)), j(1405, 9, 19)).elapsed, null);
});

test("buckets pick a grain from the range length and skip excluded entries", () => {
  const today = "2026-12-10";
  const week = periodBuckets([entry("2026-12-06", 100), entry("2026-12-06", 50, { kind: "income" }), entry("2026-12-07", 999, { excluded: true })], periodContaining("week", today), today);
  assert.equal(week.grain, "day");
  assert.deepEqual(week.buckets.map((b) => b.expense), [0, 100, 0, 0, 0, 0, 0]);
  assert.equal(week.buckets[1].income, 50);
  assert.deepEqual(week.buckets.map((b) => b.future), [false, false, false, false, false, false, true]);

  const day = periodBuckets([entry(today, 10, { occurred_time: "08:30" }), entry(today, 5)], periodContaining("day", today), today);
  assert.equal(day.grain, "hour");
  assert.equal(day.buckets[8].expense, 10);
  assert.equal(day.untimed, 1);

  const season = periodBuckets([], periodContaining("season", today), today);
  assert.equal(season.grain, "week");
  assert.equal(season.buckets[0].start, j(1405, 7, 1));
  assert.equal(season.buckets.at(-1)!.end, j(1405, 9, 30));

  const year = periodBuckets([entry(j(1405, 2, 3), 7)], periodContaining("year", today), today);
  assert.equal(year.grain, "month");
  assert.equal(year.buckets.length, 12);
  assert.equal(year.buckets[1].expense, 7);
});

test("pace adds up spending, aligns the previous period by day and projects at the daily average", () => {
  const today = "2026-12-08"; // 4th day of the week starting 2026-12-05
  const points = paceSeries([entry("2026-12-05", 100), entry("2026-12-07", 300), entry("2026-11-28", 50)], periodContaining("week", today), today);
  assert.deepEqual(points.map((p) => p.current), [100, 100, 400, 400, null, null, null]);
  assert.deepEqual(points.map((p) => p.previous), [50, 50, 50, 50, 50, 50, 50]);
  assert.deepEqual(points.map((p) => p.projected), [null, null, null, 400, 500, 600, 700]);
});

test("tag comparison splits multi-tag entries and keeps tags that only appear before", () => {
  const rows = tagComparison([entry("2026-12-01", 900, { tag_ids: ["food", "home"] }), entry("2026-12-01", 30)], [entry("2026-11-01", 100, { tag_ids: ["car"] })], "expense");
  assert.deepEqual(rows, [
    { tagId: "food", amount: 450, previous: 0 },
    { tagId: "home", amount: 450, previous: 0 },
    { tagId: null, amount: 30, previous: 0 },
    { tagId: "car", amount: 0, previous: 100 },
  ]);
});

test("history, balance, weekdays and facts", () => {
  const today = "2026-12-10";
  const entries = [entry("2026-12-09", 100), entry("2026-12-10", 40, { kind: "income" }), entry("2026-12-12", 5)];
  const history = periodHistory(entries, periodContaining("week", today), 2, today);
  assert.deepEqual(history.map((h) => [h.income, h.expense]), [[0, 0], [40, 100]]);

  // Balance now 1000 includes a future-dated 5 expense.
  assert.deepEqual(balanceSeries(entries, 1000, { start: "2026-12-08", end: "2026-12-11" }, today), [
    { date: "2026-12-08", balance: 1065 },
    { date: "2026-12-09", balance: 965 },
    { date: "2026-12-10", balance: 1005 },
  ]);

  const avg = weekdayAverages(entries, { start: "2026-12-05", end: "2026-12-18" });
  assert.equal(avg[4].average, 50); // two Wednesdays, 100 spent on one

  const facts = spendingFacts(entries, { start: "2026-12-05", end: "2026-12-10" });
  assert.deepEqual(facts, { perDay: 100 / 6, noSpendDays: 5, count: 1, busiest: { date: "2026-12-09", amount: 100 } });
});
