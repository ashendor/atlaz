-- ATLAZ supplier onboarding (invoice discounting) — run in Supabase SQL editor or via CLI.
-- Enables UUID generation.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Entities: buyers and suppliers in the network
-- ---------------------------------------------------------------------------
create table if not exists public.entities (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('buyer', 'supplier')),
  legal_name text not null,
  country text not null,
  lei text,
  tax_id text,
  annual_invoice_volume_usd numeric,
  active boolean not null default true,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists entities_kind_idx on public.entities (kind);
create index if not exists entities_active_idx on public.entities (active);

-- ---------------------------------------------------------------------------
-- Onboarding cases (supplier invoice discounting slice)
-- ---------------------------------------------------------------------------
create table if not exists public.onboarding_cases (
  id uuid primary key default gen_random_uuid(),
  case_number text not null unique,
  stage text not null default 'profile' check (stage in (
    'profile',
    'documents',
    'buyer_link',
    'eligibility',
    'review_submit',
    'approval_pending',
    'active',
    'rejected'
  )),
  supplier_entity_id uuid not null references public.entities (id) on delete restrict,
  buyer_entity_id uuid references public.entities (id) on delete set null,
  approval_status text check (approval_status in (
    'submitted',
    'in_review',
    'approved',
    'rejected'
  )),
  approval_notes text,
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists onboarding_cases_stage_idx on public.onboarding_cases (stage);
create index if not exists onboarding_cases_supplier_idx on public.onboarding_cases (supplier_entity_id);

-- ---------------------------------------------------------------------------
-- Documents (metadata + Supabase Storage path)
-- ---------------------------------------------------------------------------
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.onboarding_cases (id) on delete cascade,
  doc_type text not null,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (case_id, doc_type)
);

create index if not exists documents_case_idx on public.documents (case_id);

-- ---------------------------------------------------------------------------
-- Commercial relationships (supplier ↔ buyer)
-- ---------------------------------------------------------------------------
create table if not exists public.relationships (
  id uuid primary key default gen_random_uuid(),
  supplier_entity_id uuid not null references public.entities (id) on delete cascade,
  buyer_entity_id uuid not null references public.entities (id) on delete cascade,
  status text not null default 'active' check (status in ('pending', 'active', 'inactive')),
  created_at timestamptz not null default now(),
  unique (supplier_entity_id, buyer_entity_id)
);

-- ---------------------------------------------------------------------------
-- Risk checks (audit trail)
-- ---------------------------------------------------------------------------
create table if not exists public.risk_checks (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.onboarding_cases (id) on delete cascade,
  check_type text not null,
  status text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists risk_checks_case_idx on public.risk_checks (case_id);

-- ---------------------------------------------------------------------------
-- Product eligibility snapshot
-- ---------------------------------------------------------------------------
create table if not exists public.product_eligibility (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.onboarding_cases (id) on delete cascade,
  product_code text not null default 'invoice_discounting',
  status text not null check (status in ('eligible', 'not_eligible', 'pending')),
  reasons text[] not null default '{}',
  blockers text[] not null default '{}',
  next_actions text[] not null default '{}',
  computed_at timestamptz not null default now()
);

create index if not exists product_eligibility_case_idx on public.product_eligibility (case_id);

-- ---------------------------------------------------------------------------
-- Approval tasks (one row per case submission)
-- ---------------------------------------------------------------------------
create table if not exists public.approval_tasks (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.onboarding_cases (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer_notes text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists approval_tasks_case_idx on public.approval_tasks (case_id);

-- ---------------------------------------------------------------------------
-- Agent / AG-UI event log (append-only)
-- ---------------------------------------------------------------------------
create table if not exists public.agent_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.onboarding_cases (id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists agent_events_case_created_idx on public.agent_events (case_id, created_at);

-- ---------------------------------------------------------------------------
-- Seed demo buyers (idempotent)
-- ---------------------------------------------------------------------------
insert into public.entities (id, kind, legal_name, country, lei, annual_invoice_volume_usd, active)
values
  ('11111111-1111-4111-8111-111111111101', 'buyer', 'Contoso Retail Group', 'US', '549300ABCDEF1234567890', 50000000, true),
  ('11111111-1111-4111-8111-111111111102', 'buyer', 'Fabrikam Trading Ltd', 'GB', '549300BBBBBBBBBBBBBB01', 12000000, true),
  ('11111111-1111-4111-8111-111111111103', 'buyer', 'Northwind Importers SA', 'FR', '549300CCCCCCCCCCCCCC01', 8500000, true)
on conflict (id) do nothing;

-- Storage bucket + policies: see migration `002_storage_bucket_and_policies.sql` (run in order).

comment on table public.agent_events is 'AG-UI domain events persisted for replay and audit; stream to UI from API.';
