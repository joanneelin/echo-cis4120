-- Migration 008. Taking an open slot by standing where the capsule is.
--
-- A capsule could be sealed with a slot left open, but nothing could ever
-- fill it: only the creator could add a member, and a non-member could not
-- even see the capsule to ask. The place is already the key to opening a
-- capsule, so it is the key to joining one too.

-- ------------------------------------------------- what is open near here
-- security definer, because the caller is by definition not a member yet and
-- so cannot see the row through the normal read policy.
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

-- ------------------------------------------------- taking the slot
-- One call rather than a set of insert policies: joining is a membership row,
-- a presence row and closing the slot, and half of that happening would leave
-- a capsule nobody can open.
create or replace function join_capsule(cid text, body text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  is_open boolean;
begin
  if auth.uid() is null then
    return false;
  end if;

  -- Lock the row, so two people cannot take the same slot at once.
  select open_slot into is_open from capsules where id = cid for update;
  if is_open is null or not is_open then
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

  update capsules set open_slot = false where id = cid;
  return true;
end;
$$;

-- Check: standing on Prairie Creek, with an open-slot capsule nearby.
--   select * from capsules_open_near(41.3800, -124.0200, 1000);
