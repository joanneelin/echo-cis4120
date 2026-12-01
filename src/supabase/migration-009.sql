-- Migration 009. An open slot is for a named person.
--
-- Until now any account standing at the place could take an open slot. That
-- meant a stranger could seal a card into your capsule, read your card when
-- it opened, and, because the capsule then needs every member present, keep
-- it shut until the backstop date. Standing somewhere is proof of being
-- there; it is not proof of being invited.

alter table capsules add column if not exists slot_for uuid references auth.users(id);

-- An open slot with nobody named is open to nobody. Existing capsules with a
-- slot left open become unjoinable rather than joinable by anyone.
-- (Nothing to migrate: slot_for is null for all of them, which is the point.)

-- ------------------------------------------------- who you can name
-- A prototype stand-in for contacts: the other accounts on the project. Real
-- Echo would name people you actually know. With two seeded accounts this is
-- a list of one, which is honest about what it is.
create or replace function list_people()
returns table (id uuid, email text)
language sql
stable
security definer
set search_path = public
as $$
  select u.id, u.email::text
  from auth.users u
  where u.id <> auth.uid()
  order by u.email
  limit 20;
$$;

-- ------------------------------------------------- only the named person
create or replace function capsules_open_near(p_lat double precision, p_lng double precision, p_radius_m double precision)
returns table (id text, place text, lat double precision, lng double precision, distance_m double precision)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.place, c.lat, c.lng,
         6371000 * 2 * asin(sqrt(
           power(sin(radians(c.lat - p_lat) / 2), 2) +
           cos(radians(p_lat)) * cos(radians(c.lat)) *
           power(sin(radians(c.lng - p_lng) / 2), 2)
         )) as distance_m
  from capsules c
  where c.open_slot
    and c.slot_for = auth.uid()          -- the slot was left for you
    and not exists (
      select 1 from capsule_members m
      where m.capsule_id = c.id and m.user_id = auth.uid()
    )
    and 6371000 * 2 * asin(sqrt(
          power(sin(radians(c.lat - p_lat) / 2), 2) +
          cos(radians(p_lat)) * cos(radians(c.lat)) *
          power(sin(radians(c.lng - p_lng) / 2), 2)
        )) <= p_radius_m
  order by distance_m
  limit 5;
$$;

create or replace function join_capsule(cid text, body text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  is_open boolean;
  named   uuid;
begin
  if auth.uid() is null then
    return false;
  end if;

  select open_slot, slot_for into is_open, named from capsules where id = cid for update;

  -- Being there is necessary. Being the person it was left for is also
  -- necessary, and this is the only place that can check it.
  if is_open is null or not is_open or named is distinct from auth.uid() then
    return false;
  end if;

  if exists (select 1 from capsule_members where capsule_id = cid and user_id = auth.uid()) then
    return false;
  end if;

  insert into capsule_members (capsule_id, user_id) values (cid, auth.uid());
  insert into presence (capsule_id, user_id, at_spot) values (cid, auth.uid(), true)
    on conflict (capsule_id, user_id) do update set at_spot = true;
  insert into sealed_cards (capsule_id, author_id, body) values (cid, auth.uid(), body)
    on conflict (capsule_id, author_id) do nothing;

  update capsules set open_slot = false, slot_for = null where id = cid;
  return true;
end;
$$;
