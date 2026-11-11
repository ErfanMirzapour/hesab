-- SMS imports stored the exact instant in occurred_at but left occurred_time (what the app shows) empty.
-- Fill it in for existing imports, using Tehran local time.
update public.entries
set occurred_time = date_trunc('minute', (occurred_at at time zone 'Asia/Tehran')::time)
where source = 'sms' and occurred_time is null and occurred_at is not null;
