import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spendingByTag, totals, monthlySeries } from '../src/lib/stats';
import type { Entry } from '../src/lib/types';

const entry = (values: Partial<Entry>): Entry => ({ id: '1', kind: 'expense', amount: 120, title: 'test', note: null, occurred_on: '2026-11-11', created_at: '2026-11-11T00:00:00Z', occurred_time: null, excluded: false, tag_ids: [], ...values });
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
