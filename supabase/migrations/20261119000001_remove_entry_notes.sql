-- Deploy the updated SMS import function and app before removing this column.
-- Preserve existing notes in a schema accessible only to database administrators.
do $$
begin
  create schema if not exists hesab_private;
  revoke all on schema hesab_private from public, anon, authenticated, service_role;

  create table if not exists hesab_private.legacy_entry_notes (
    entry_id uuid primary key references public.entries(id) on delete cascade,
    note text not null
  );
  alter table hesab_private.legacy_entry_notes enable row level security;

  lock table public.entries in access exclusive mode;
  insert into hesab_private.legacy_entry_notes (entry_id, note)
  select id, note from public.entries where note is not null;

  alter table public.entries drop column note;
end;
$$;
