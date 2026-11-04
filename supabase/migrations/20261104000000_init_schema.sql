create table public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  color text not null default '#667085' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income','expense')),
  amount bigint not null check (amount > 0),
  title text not null check (char_length(title) between 1 and 120),
  note text,
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index entries_user_date_idx on public.entries (user_id, occurred_on desc);

create table public.entry_tags (
  entry_id uuid not null references public.entries(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (entry_id, tag_id)
);
create index entry_tags_tag_idx on public.entry_tags (tag_id);

alter table public.tags enable row level security;
alter table public.entries enable row level security;
alter table public.entry_tags enable row level security;

create policy "own tags" on public.tags for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own entries" on public.entries for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own entry tags" on public.entry_tags for all to authenticated
  using (exists (select 1 from public.entries e where e.id = entry_id and e.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.entries e where e.id = entry_id and e.user_id = (select auth.uid()))
    and exists (select 1 from public.tags t where t.id = tag_id and t.user_id = (select auth.uid()))
  );

-- Move every entry from one tag to another, then delete the source tag.
create or replace function public.merge_tag(source uuid, target uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if source = target then
    raise exception 'Cannot merge a tag into itself';
  end if;
  if not exists (select 1 from public.tags where id = target and user_id = auth.uid()) then
    raise exception 'Target tag not found';
  end if;
  insert into public.entry_tags (entry_id, tag_id)
    select entry_id, target from public.entry_tags where tag_id = source
    on conflict do nothing;
  delete from public.tags where id = source and user_id = auth.uid();
end;
$$;
