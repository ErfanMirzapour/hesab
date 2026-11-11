alter table public.entries
  add column if not exists balance bigint,
  add column if not exists occurred_at timestamptz,
  add column if not exists source text not null default 'manual' check (source in ('manual','sms'));

create table public.import_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  token_hash text not null unique,
  label text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index import_tokens_user_idx on public.import_tokens (user_id);
alter table public.import_tokens enable row level security;
create policy "own tokens read" on public.import_tokens for select to authenticated using ((select auth.uid()) = user_id);
create policy "own tokens delete" on public.import_tokens for delete to authenticated using ((select auth.uid()) = user_id);

create table public.sms_inbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  raw_text text not null,
  text_hash text not null,
  status text not null default 'pending' check (status in ('pending','imported','failed','dismissed')),
  error text,
  parsed jsonb,
  entry_id uuid references public.entries(id) on delete set null,
  received_at timestamptz not null default now(),
  unique (user_id, text_hash)
);
create index sms_inbox_user_status_idx on public.sms_inbox (user_id, status, received_at desc);
create index sms_inbox_entry_idx on public.sms_inbox (entry_id);
alter table public.sms_inbox enable row level security;
create policy "own sms read" on public.sms_inbox for select to authenticated using ((select auth.uid()) = user_id);
create policy "own sms update" on public.sms_inbox for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own sms delete" on public.sms_inbox for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function public.create_import_token(label text default 'iPhone Shortcut')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  tok text;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.import_tokens (user_id, token_hash, label)
    values (auth.uid(), encode(sha256(convert_to(tok, 'UTF8')), 'hex'), label);
  return tok;
end;
$$;
revoke execute on function public.create_import_token(text) from public, anon;
grant execute on function public.create_import_token(text) to authenticated;
