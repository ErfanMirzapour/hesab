import { test } from 'node:test';
import assert from 'node:assert/strict';
import { counted, tagStats, totals } from '../src/lib/stats';
import { todayIso, monthKey, shiftMonthKey, monthRange } from '../src/lib/jalali';
import type { Entry, Tag } from '../src/lib/types';

test('older excluded entries do not dilute monthly average', () => {
  const tag: Tag = { id: 't', name: 'test', color: '#000000', created_at: '' };
  const entry: Entry = { id: '1', kind: 'expense', amount: 120, title: 'test', note: null, occurred_on: todayIso(), occurred_time: null, excluded: false, created_at: '', tag_ids: ['t'] };
  const old = monthRange(shiftMonthKey(monthKey(todayIso()), -11))[0];
  const stats = tagStats([entry, { ...entry, id: '2', occurred_on: old, excluded: true }], [tag])[0];
  assert.equal(stats.monthlyAverage, 120);
  assert.equal(stats.count, 2);
  assert.equal(stats.firstUsed, old);
});

test('counted() brings excluded entries back into the totals only when asked', () => {
  const base: Entry = { id: '1', kind: 'expense', amount: 100, title: 't', note: null, occurred_on: todayIso(), occurred_time: null, excluded: false, created_at: '', tag_ids: [] };
  const list = [base, { ...base, id: '2', amount: 50, excluded: true }];
  assert.equal(totals(counted(list, false)).expense, 100);
  assert.equal(totals(counted(list, true)).expense, 150);
  assert.equal(list[1].excluded, true); // input is not mutated
});
