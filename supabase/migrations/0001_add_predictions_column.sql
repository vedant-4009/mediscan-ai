-- ===========================================================================
-- MediScan AI — migration 0001
-- Adds an optional `predictions` JSONB column to the `scans` table so the
-- full multi-disease result (ranked pathologies, primary finding, model
-- metadata) can be stored alongside the existing summary columns.
--
-- Safe to run more than once (IF NOT EXISTS). The frontend degrades
-- gracefully if this column is absent, so applying it is recommended but
-- not strictly required.
--
-- How to apply:
--   Supabase Dashboard -> SQL Editor -> paste this file -> Run
-- ===========================================================================

alter table if exists public.scans
  add column if not exists predictions jsonb;

comment on column public.scans.predictions is
  'Full multi-disease analysis payload: { predictions: [...], primary, normal, models }. Optional.';
