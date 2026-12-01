-- Migration 003. Lets a signed-in user seal a new capsule. Run after 002.

-- Who made it. Needed so the insert policies below can be safe: without it,
-- "you may add yourself as a member" would let anyone join a stranger's
-- capsule and read their sealed cards.
alter table capsules add column if not exists created_by uuid references auth.users(id);

drop policy if exists "signed in users create capsules" on capsules;
drop policy if exists "the creator adds members"        on capsule_members;
drop policy if exists "you set your own presence row"   on presence;

create policy "signed in users create capsules"
  on capsules for insert to authenticated
  with check (created_by = auth.uid());

-- Only onto a capsule you made, and only yourself.
create policy "the creator adds members"
  on capsule_members for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (select 1 from capsules c where c.id = capsule_id and c.created_by = auth.uid())
  );

-- The three seeded capsules predate created_by, so claim them for whoever is
-- already a member. Without this they stay unowned and unreadable by the
-- creator policies.
update capsules c
set created_by = m.user_id
from capsule_members m
where m.capsule_id = c.id and c.created_by is null;

-- Check: should list your capsules with a created_by set.
-- select id, place, created_by from capsules;
