-- Optional time of day for an entry, and a flag to leave it out of totals and charts
-- (debts, transfers between own accounts, etc.).
alter table public.entries
  add column occurred_time time,
  add column excluded boolean not null default false;
