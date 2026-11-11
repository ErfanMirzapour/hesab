import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBluSms } from '../supabase/functions/sms-import/parse';

const sms = (time: string, date: string) =>
  `بلو\nبرداشت پول\nعرفان عزیز، 18,198,000ریال از حساب شما پرید.\nموجودی: 147,500,291 ریال\n${time}\n${date}`;

test('parses the time of day from a Blu SMS', () => {
  const r = parseBluSms(sms('۱۸:۴۹', '۱۴۰۵.۰۸.۲۰'));
  assert.ok(r.ok);
  assert.equal(r.data.occurredOn, '2026-11-11');
  assert.equal(r.data.occurredTime, '18:49');
  assert.equal(r.data.occurredAt, '2026-11-11T15:19:00.000Z');
});

test('zero-pads a single-digit hour', () => {
  const r = parseBluSms(sms('۱:۰۰', '۱۴۰۵.۰۸.۱۶'));
  assert.ok(r.ok);
  assert.equal(r.data.occurredOn, '2026-11-07');
  assert.equal(r.data.occurredTime, '01:00');
});

test('occurredTime is null when the SMS has no time', () => {
  const r = parseBluSms('بلو\nبرداشت پول\nعرفان عزیز، 2,790,000ریال از حساب شما پرید.\n۱۴۰۵.۰۸.۱۶');
  assert.ok(r.ok);
  assert.equal(r.data.occurredTime, null);
});
