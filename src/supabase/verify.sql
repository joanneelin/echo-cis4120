-- Run this after seed.sql. Unlike the inserts, this returns a row you can read.
-- Expected: 3 capsules, 2 members, 2 presence rows, 2 sealed cards, is_open false.
--
-- If members/presence/cards come back 0, the seed found no matching users and
-- silently inserted nothing. Check the emails with the second query below.

select
  (select count(*) from capsules)                                  as capsules,
  (select count(*) from capsule_members where capsule_id = 'prairie') as members,
  (select count(*) from presence       where capsule_id = 'prairie') as presence_rows,
  (select count(*) from sealed_cards   where capsule_id = 'prairie') as sealed_cards,
  capsule_is_open('prairie')                                        as is_open;

-- If any count was 0, run this on its own to see what the accounts are called:
--   select email from auth.users;
-- The emails must be exactly joanne@echo.test and mia@echo.test, or edit
-- seed.sql to match what you actually made and run it again.

-- To watch the seal open, flip both presence rows and re-run the query above:
--   update presence set at_spot = true where capsule_id = 'prairie';
-- is_open becomes true. Then put it back:
--   update presence set at_spot = false where capsule_id = 'prairie';
