-- Migration 006. Stores where things were placed on a canvas.
alter table layers add column if not exists items jsonb;
