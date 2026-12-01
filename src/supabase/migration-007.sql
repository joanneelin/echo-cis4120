-- Migration 007. Honours "do not let anyone else seal here".
--
-- The choice was collected on the create screen and then thrown away: every
-- capsule behaved as though a second slot were open.

alter table capsules add column if not exists open_slot boolean not null default true;

-- The seeded ones: Prairie Creek is shared, so it has no slot left.
update capsules set open_slot = false where id = 'prairie';
