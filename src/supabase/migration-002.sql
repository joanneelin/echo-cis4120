-- Migration 002. Run after schema.sql and seed.sql. Re-runnable.
--
-- 1. A capsule opens when YOU are at the spot, rather than when everyone is.
-- 2. Adds layers: the note and photo added on a return visit, so they persist.
-- 3. Adds a storage bucket for the photos.

-- ------------------------------------------------- 1. the unlock rule
-- The other person's card is still withheld until the capsule opens. What
-- changed is that your own arrival is enough to open it.
create or replace function capsule_is_open(cid text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce((select backstop <= current_date from capsules where id = cid), false)
    or coalesce((
      select p.at_spot
      from presence p
      where p.capsule_id = cid and p.user_id = auth.uid()
    ), false);
$$;

-- ------------------------------------------------- 2. layers
create table if not exists layers (
  id         uuid primary key default gen_random_uuid(),
  capsule_id text not null references capsules(id) on delete cascade,
  author_id  uuid not null references auth.users(id) on delete cascade,
  note       text,
  photo_path text,
  created_at timestamptz not null default now()
);

alter table layers enable row level security;

drop policy if exists "members read layers on their capsules" on layers;
drop policy if exists "you add your own layers"               on layers;

-- Layers are the open part of a capsule: once it is open, both people see
-- what was added. Still gated on the capsule being open.
create policy "members read layers on their capsules"
  on layers for select
  using (is_member(capsule_id) and capsule_is_open(capsule_id));

create policy "you add your own layers"
  on layers for insert
  with check (author_id = auth.uid() and is_member(capsule_id));

-- ------------------------------------------------- 3. photo storage
insert into storage.buckets (id, name, public)
values ('layers', 'layers', false)
on conflict (id) do nothing;

drop policy if exists "read layer photos"   on storage.objects;
drop policy if exists "upload layer photos" on storage.objects;

create policy "read layer photos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'layers');

create policy "upload layer photos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'layers' and owner = auth.uid());

-- ------------------------------------------------- check
-- false until you set your own presence, then true:
--   select capsule_is_open('prairie');
