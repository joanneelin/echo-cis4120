-- Echo backend. Requirements 4 and the sealed half of it.
-- Paste this into the Supabase SQL editor once, on a new project.
--
-- The point of this file: "sealed" is enforced here, not in the app. A phone
-- that asks for a sealed card gets nothing back, so the promise is true at the
-- network layer and we can prove it by looking at the response.

create table if not exists capsules (
  id        text primary key,
  place     text        not null,
  lat       double precision not null,
  lng       double precision not null,
  backstop  date        not null
);

create table if not exists capsule_members (
  capsule_id text not null references capsules(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  primary key (capsule_id, user_id)
);

-- One row per member per capsule. Each phone writes only its own row.
create table if not exists presence (
  capsule_id text not null references capsules(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  at_spot    boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (capsule_id, user_id)
);

-- The face-down cards. One per person per capsule.
create table if not exists sealed_cards (
  id         uuid primary key default gen_random_uuid(),
  capsule_id text not null references capsules(id) on delete cascade,
  author_id  uuid not null references auth.users(id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now(),
  -- one card per person per capsule, which is the mechanic
  unique (capsule_id, author_id)
);

-- ---------------------------------------------------------------- the rule
-- A capsule is open when every member is at the spot, or when the backstop
-- date has passed. This is the whole unlock condition, in one place.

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
      select count(*) > 0 and bool_and(coalesce(p.at_spot, false))
      from capsule_members m
      left join presence p
        on p.capsule_id = m.capsule_id and p.user_id = m.user_id
      where m.capsule_id = cid
    ), false);
$$;

-- ---------------------------------------------------------------- policies

alter table capsules        enable row level security;
alter table capsule_members enable row level security;
alter table presence        enable row level security;
alter table sealed_cards    enable row level security;

create policy "members read their own capsules"
  on capsules for select
  using (exists (
    select 1 from capsule_members m
    where m.capsule_id = capsules.id and m.user_id = auth.uid()
  ));

create policy "members read the membership of their capsules"
  on capsule_members for select
  using (exists (
    select 1 from capsule_members m
    where m.capsule_id = capsule_members.capsule_id and m.user_id = auth.uid()
  ));

create policy "members read presence on their capsules"
  on presence for select
  using (exists (
    select 1 from capsule_members m
    where m.capsule_id = presence.capsule_id and m.user_id = auth.uid()
  ));

-- A phone can say where it is, and only about itself.
create policy "a phone writes only its own presence"
  on presence for insert
  with check (user_id = auth.uid());

create policy "a phone updates only its own presence"
  on presence for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- This is requirement 4's second half. You can always read what you yourself
-- sealed, because you wrote it. The other person's card does not leave the
-- database until the capsule is open.
create policy "sealed cards stay sealed"
  on sealed_cards for select
  using (
    exists (
      select 1 from capsule_members m
      where m.capsule_id = sealed_cards.capsule_id and m.user_id = auth.uid()
    )
    and (author_id = auth.uid() or capsule_is_open(sealed_cards.capsule_id))
  );

create policy "you can seal your own card"
  on sealed_cards for insert
  with check (author_id = auth.uid());

-- ---------------------------------------------------------------- realtime
-- Realtime is opt-in per table. Without this line the other phone's arrival
-- never reaches us and requirement 4 silently fails.
alter publication supabase_realtime add table presence;
