import { test } from "node:test";
import assert from "node:assert/strict";
import { inDateRange, spendingBuckets, spendingIncreases, spendingRanges } from "../src/lib/dashboard";
import { jalaliToIso } from "../src/lib/jalali";
import { totals } from "../src/lib/stats";
import type { Entry } from "../src/lib/types";

function expense(occurred_on: string, amount: number, fields: Partial<Entry> = {}): Entry {
  return { id: occurred_on, kind: "expense", title: "Test entry", amount, occurred_on, occurred_time: null, excluded: false, created_at: occurred_on, tag_ids: [], ...fields };
}

test("a Saturday week compares matching elapsed days and omits future and excluded entries", () => {
  const { current, previous } = spendingRanges("2026-11-17", "week");
  assert.deepEqual(current, { start: "2026-11-14", end: "2026-11-17" });
  assert.deepEqual(previous, { start: "2026-11-07", end: "2026-11-10" });
  const entries = [
    expense("2026-11-14", 100),
    expense("2026-11-16", 500, { kind: "income" }),
    expense("2026-11-17", 80, { excluded: true }),
    expense("2026-11-18", 900),
    expense("2026-11-10", 50),
    expense("2026-11-11", 400),
  ];
  assert.deepEqual(spendingBuckets(entries, current, false).map(({ expense }) => expense), [100, 0, 0, 0]);
  assert.equal(totals(inDateRange(entries, previous)).expense, 50);
});

test("Jalali month comparisons stop at the last common day when the previous month is shorter", () => {
  const date = (jy: number, jm: number, jd: number) => jalaliToIso({ jy, jm, jd });
  const { current, comparison, previous } = spendingRanges(date(1405, 1, 31), "month");
  assert.deepEqual(current, { start: date(1405, 1, 1), end: date(1405, 1, 31) });
  assert.deepEqual(comparison, { start: date(1405, 1, 1), end: date(1405, 1, 29) });
  assert.deepEqual(previous, { start: date(1404, 12, 1), end: date(1404, 12, 29) });
});

test("eight-week view includes seven complete weeks and the current week to date", () => {
  const { current, previous } = spendingRanges("2026-11-17", "eightWeeks");
  const buckets = spendingBuckets([expense("2026-09-26", 100), expense("2026-11-17", 200)], current, true);
  assert.equal(buckets.length, 8);
  assert.deepEqual(buckets[0], { start: "2026-09-26", end: "2026-10-02", expense: 100 });
  assert.deepEqual(buckets.at(-1), { start: "2026-11-14", end: "2026-11-17", expense: 200 });
  assert.deepEqual(previous, { start: "2026-08-01", end: "2026-09-22" });
});

test("tag changes rank the largest increases and split multi-tag expenses", () => {
  const row = (amount: number, tag_ids: string[], excluded = false) => expense("2026-11-17", amount, { tag_ids, excluded });
  assert.deepEqual(spendingIncreases(
    [row(900, ["food", "home"]), row(300, []), row(999, ["excluded"], true), row(10, ["other"])],
    [row(100, ["food"]), row(12, ["other"])],
  ), [
    { tagId: "home", increase: 450 },
    { tagId: "food", increase: 350 },
    { tagId: null, increase: 300 },
  ]);
});
