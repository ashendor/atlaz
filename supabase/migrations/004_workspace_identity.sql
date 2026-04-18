-- Workspace identity: profiles + per-user onboarding cases (auth-linked).
-- Run after 001. Existing public.onboarding_cases (supplier slice) stays; workspace_onboarding_cases links users to flows.

create table if not exists public.user_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  full_name text,
  company_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists user_profiles_auth_idx on public.user_profiles (auth_user_id);

-- One logical “workspace case” per user per entity journey; supplier_case_id bridges to invoice-discounting onboarding_cases.
create table if not exists public.workspace_onboarding_cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null check (entity_type in ('supplier', 'buyer', 'funder')),
  current_stage text not null default 'entry',
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  progress_percent int not null default 0 check (progress_percent >= 0 and progress_percent <= 100),
  supplier_case_id uuid references public.onboarding_cases (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workspace_onboarding_cases_user_idx
  on public.workspace_onboarding_cases (user_id);
create index if not exists workspace_onboarding_cases_status_idx
  on public.workspace_onboarding_cases (status);

comment on table public.user_profiles is 'App profile keyed to Supabase Auth; created/updated via API.';
comment on table public.workspace_onboarding_cases is 'Workspace state: role + stage; A2UI + AG-UI drive UI from this row.';

-- RLS
alter table public.user_profiles enable row level security;
alter table public.workspace_onboarding_cases enable row level security;

create policy "Users can read own profile"
  on public.user_profiles for select
  using (auth.uid() = auth_user_id);

create policy "Users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = auth_user_id);

create policy "Users can insert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = auth_user_id);

create policy "Users read own workspace cases"
  on public.workspace_onboarding_cases for select
  using (auth.uid() = user_id);

create policy "Users insert own workspace cases"
  on public.workspace_onboarding_cases for insert
  with check (auth.uid() = user_id);

create policy "Users update own workspace cases"
  on public.workspace_onboarding_cases for update
  using (auth.uid() = user_id);
