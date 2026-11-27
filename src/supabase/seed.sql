-- Demo data. Run this AFTER schema.sql, and after creating the two users in
-- Authentication > Users. It looks them up by email so no ids are pasted.
--
-- Create these two first, with "Auto Confirm User" ticked:
--   joanne@echo.test
--   mia@echo.test

insert into capsules (id, place, lat, lng, backstop) values
  ('prairie',  'Prairie Creek Redwoods, CA',  41.3800, -124.0200, '2027-05-23'),
  ('alameda',  'Alameda, CA',                 37.7652, -122.2416, '2027-06-02'),
  ('landsend', 'Lands End, San Francisco',    37.7799, -122.5055, '2026-05-17')
on conflict (id) do nothing;

-- Both people are on the Prairie Creek capsule, which is the one the demo opens.
insert into capsule_members (capsule_id, user_id)
select 'prairie', id from auth.users
where email in ('joanne@echo.test', 'mia@echo.test')
on conflict do nothing;

-- Presence starts false for both. The phones flip their own row.
insert into presence (capsule_id, user_id, at_spot)
select 'prairie', id, false from auth.users
where email in ('joanne@echo.test', 'mia@echo.test')
on conflict (capsule_id, user_id) do nothing;

-- The two face-down cards. These are the rows the policy withholds.
insert into sealed_cards (capsule_id, author_id, body)
select
  'prairie',
  id,
  case when email = 'joanne@echo.test'
    then 'I kept thinking about how long these have been standing here and how we got twenty minutes'
    else 'i''d do the four hour drive again tomorrow'
  end
from auth.users
where email in ('joanne@echo.test', 'mia@echo.test')
on conflict (capsule_id, author_id) do nothing;

-- ---------------------------------------------------------------- the proof
-- Requirement 4 asks us to show the cards are withheld at the network layer.
-- This returns false until both presence rows are true:
--   select capsule_is_open('prairie');
--
-- To watch it flip, set one phone's row by hand:
--   update presence set at_spot = true
--   where capsule_id = 'prairie'
--     and user_id = (select id from auth.users where email = 'mia@echo.test');
