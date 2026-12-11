-- ============================================================================
-- Guestbook / Public Comments Table (Hardened for Supabase PostgreSQL)
-- Run this once in your Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.guestbook_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 32),
  message text not null check (char_length(trim(message)) between 2 and 280),
  ip_hash text not null,
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

-- Fast index for public timeline feed (newest first)
create index if not exists idx_guestbook_approved_created
  on public.guestbook_entries (created_at desc)
  where approved = true;

-- Fast index for persistent serverless rate limiting per hashed IP
create index if not exists idx_guestbook_ip_created
  on public.guestbook_entries (ip_hash, created_at desc);

-- ============================================================================
-- STRICT ROW LEVEL SECURITY (RLS)
-- Prevents attackers from bypassing Next.js API moderation/rate-limiting by
-- calling Supabase REST API directly with the anon key.
-- ============================================================================
alter table public.guestbook_entries enable row level security;

-- Drop old policies if re-running script
drop policy if exists "Public can read approved entries" on public.guestbook_entries;

-- Allow read-only access to approved rows (Note: never expose ip_hash in client queries)
create policy "Public can read approved entries"
  on public.guestbook_entries
  for select
  to anon, authenticated
  using (approved = true);

-- Explicitly REVOKE direct write privileges from public roles.
-- All inserts MUST pass through Next.js /api/guestbook using SUPABASE_SERVICE_ROLE_KEY.
revoke insert, update, delete on public.guestbook_entries from anon, authenticated;
