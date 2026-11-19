import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentBalance, spendingByTag, totals, monthlySeries } from '../src/lib/stats';
import type { Entry } from '../src/lib/types';

const entry = (values: Partial<Entry>): Entry => ({ id: '1', kind: 'expense', amount: 120, title: 'test', occurred_on: '2026-11-11', created_at: '2026-11-11T00:00:00Z', occurred_time: null, excluded: false, tag_ids: [], ...values });
test('tag breakdown accounts for each expense exactly once', () => {
  const rows = spendingByTag([entry({ tag_ids: ['a', 'b'] }), entry({ id: '2', amount: 30 })]);
  assert.deepEqual(new Map(rows.map(r => [r.tagId, r.amount])), new Map([['a', 60], ['b', 60], [null, 30]]));
  assert.equal(rows.reduce((sum, r) => sum + r.amount, 0), 150);
});
test('income and expense totals agree with monthly series', () => {
  const rows = [entry({}), entry({ id: '2', kind: 'income', amount: 200 })];
  assert.deepEqual(totals(rows), { income: 200, expense: 120, net: 80 });
  assert.deepEqual(monthlySeries(rows, 1, 140508).map(({income, expense}) => ({income, expense})), [{income: 200, expense: 120}]);
});

test('balance resets at save time and counts only subsequently recorded entries', () => {
  const rows = [
    entry({ kind: 'income', amount: 300, created_at: '2026-11-09T00:00:00Z' }),
    entry({ kind: 'income', amount: 80, created_at: '2026-11-11T00:00:00Z' }),
    entry({ amount: 35, occurred_on: '2026-11-08', created_at: '2026-11-12T00:00:00Z' }),
    entry({ amount: 20, excluded: true, created_at: '2026-11-13T00:00:00Z' }),
  ];
  const checkpoint = { amount: -50, set_at: '2026-11-10T00:00:00Z' };
  assert.equal(currentBalance(rows, null, false), 345);
  assert.equal(currentBalance(rows, checkpoint, false), -5);
  assert.equal(currentBalance(rows, checkpoint, true), -25);
  assert.equal(currentBalance(rows, { amount: 0, set_at: '2026-11-13T00:00:00Z' }, true), 0);
});
