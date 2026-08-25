-- ===========================================================================
-- MediScan AI — reference schema
-- ---------------------------------------------------------------------------
-- This mirrors the Supabase tables the app expects. If you already created
-- `scans` and `profiles`, you only need migration 0001 (the predictions
-- column). This file is provided so a fresh Supabase project can be set up
-- from scratch.
--
-- How to apply: Supabase Dashboard -> SQL Editor -> paste -> Run
-- ===========================================================================

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  hospital text,
  specialization text,
  created_at timestamptz default now()
);

-- ---------- scans ----------
create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  diagnosis text,
  confidence double precision,
  recommendation text,
  heatmap text,               -- base64 JPEG (Grad-CAM)
  patient_name text,
  notes text,
  predictions jsonb,          -- full multi-disease payload (optional)
  created_at timestamptz default now()
);

create index if not exists scans_user_id_created_at_idx
  on public.scans (user_id, created_at desc);

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.scans enable row level security;

-- profiles: a user can read/write only their own row
drop policy if exists "profiles_own" on public.profiles;
create policy "profiles_own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

-- scans: a user can read/write only their own scans
drop policy if exists "scans_own" on public.scans;
create policy "scans_own" on public.scans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
