-- Migration 004. Fixes creating a capsule. Run after 003.
--
-- The bug: "the creator adds members" checked ownership with a subquery on
-- capsules, but capsules has its own select policy requiring membership. To
-- become a member you had to already be one, so every member insert failed
-- with "new row violates row-level security policy".
--
-- Same shape as the capsule_members recursion fixed earlier. The rule: a
-- policy that reads another RLS-protected table has to go through a security
-- definer function, which runs as the owner and so skips RLS inside itself.

create or replace function is_capsule_creator(cid text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from capsules where id = cid and created_by = auth.uid()
  );
$$;

drop policy if exists "the creator adds members"     on capsule_members;
drop policy if exists "members read their own capsules" on capsules;

create policy "the creator adds members"
  on capsule_members for insert to authenticated
  with check (user_id = auth.uid() and is_capsule_creator(capsule_id));

-- The creator also has to be able to read the capsule in the moment between
-- creating it and joining it.
create policy "members read their own capsules"
  on capsules for select
  using (is_member(id) or created_by = auth.uid());

-- Lets a creator clean up, which the tests need and the app will want.
drop policy if exists "the creator deletes their capsule" on capsules;
create policy "the creator deletes their capsule"
  on capsules for delete to authenticated
  using (created_by = auth.uid());
