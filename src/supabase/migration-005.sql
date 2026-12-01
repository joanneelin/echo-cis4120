-- Migration 005. Back to the two-person rule, on one device.
--
-- The rule is honestly "everyone on the capsule is at the spot". What makes
-- one device enough is that Mia is already standing there, which is an
-- ordinary thing to be true: one of you arrives first. Your arrival is the
-- last condition, so the glass clears when you get there.
--
-- A capsule you seal yourself has one member, so bool_and over that one row
-- is just your own presence. Solo capsules still work, with no special case.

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

-- Mia got to the spot first.
update presence
set at_spot = true, updated_at = now()
where capsule_id = 'prairie'
  and user_id = (select id from auth.users where email = 'mia@echo.test');

-- Check: false until you arrive too, then true.
--   select capsule_is_open('prairie');
