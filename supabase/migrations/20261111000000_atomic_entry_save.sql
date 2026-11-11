-- Run entry and tag changes together under the caller's row-level security.
create or replace function public.save_entry(entry_id uuid, entry_data jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare saved_id uuid;
begin
  if entry_id is null then
    insert into public.entries (kind, amount, title, note, occurred_on, occurred_time, excluded)
    values (entry_data->>'kind', (entry_data->>'amount')::bigint, entry_data->>'title', entry_data->>'note', (entry_data->>'occurred_on')::date, nullif(entry_data->>'occurred_time', '')::time, coalesce((entry_data->>'excluded')::boolean, false))
    returning id into saved_id;
  else
    update public.entries set kind = entry_data->>'kind', amount = (entry_data->>'amount')::bigint,
      title = entry_data->>'title', note = entry_data->>'note', occurred_on = (entry_data->>'occurred_on')::date,
      occurred_time = nullif(entry_data->>'occurred_time', '')::time, excluded = coalesce((entry_data->>'excluded')::boolean, false)
    where id = entry_id returning id into saved_id;
    if saved_id is null then raise exception 'Entry not found'; end if;
    delete from public.entry_tags where entry_tags.entry_id = saved_id;
  end if;
  insert into public.entry_tags (entry_id, tag_id)
    select saved_id, value::uuid from jsonb_array_elements_text(entry_data->'tag_ids');
end;
$$;
