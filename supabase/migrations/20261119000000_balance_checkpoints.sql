create table public.balance_checkpoints (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  amount bigint not null check (amount between -9007199254740991 and 9007199254740991),
  set_at timestamptz not null default clock_timestamp()
);

alter table public.balance_checkpoints enable row level security;
create policy "own balance checkpoint" on public.balance_checkpoints
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update on public.balance_checkpoints to authenticated;

create function public.set_balance(new_amount bigint)
returns void language sql security invoker set search_path = '' as $$
  insert into public.balance_checkpoints (amount) values (new_amount)
  on conflict (user_id) do update set amount = excluded.amount, set_at = clock_timestamp();
$$;

revoke execute on function public.set_balance(bigint) from public, anon;
grant execute on function public.set_balance(bigint) to authenticated;

-- Run entry and tag changes together under the caller's row-level security.
create or replace function public.save_entry(entry_id uuid, entry_data jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare saved_id uuid;
begin
  if entry_id is null then
    insert into public.entries (kind, amount, title, occurred_on, occurred_time, excluded)
    values (entry_data->>'kind', (entry_data->>'amount')::bigint, entry_data->>'title', (entry_data->>'occurred_on')::date, nullif(entry_data->>'occurred_time', '')::time, coalesce((entry_data->>'excluded')::boolean, false))
    returning id into saved_id;
  else
    update public.entries set kind = entry_data->>'kind', amount = (entry_data->>'amount')::bigint,
      title = entry_data->>'title', occurred_on = (entry_data->>'occurred_on')::date,
      occurred_time = nullif(entry_data->>'occurred_time', '')::time, excluded = coalesce((entry_data->>'excluded')::boolean, false)
    where id = entry_id returning id into saved_id;
    if saved_id is null then raise exception 'Entry not found'; end if;
    delete from public.entry_tags where entry_tags.entry_id = saved_id;
  end if;
  insert into public.entry_tags (entry_id, tag_id)
    select saved_id, value::uuid from jsonb_array_elements_text(entry_data->'tag_ids');
end;
$$;
