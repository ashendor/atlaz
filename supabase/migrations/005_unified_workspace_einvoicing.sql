-- Unified workspace operating model: organisations (multi-role), programme enrolments, eInvoicing, counterparties.
-- ATLAZ is one persistent workspace; these tables back programme execution without route changes.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Organisations — legal entity; one user profile links via default_organisation_id
-- ---------------------------------------------------------------------------
create table if not exists public.organisations (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null,
  registration_number text,
  country text not null default 'US',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists organisations_country_idx on public.organisations (country);

comment on table public.organisations is 'Company record; supports multiple participation roles via organisation_participations.';

-- ---------------------------------------------------------------------------
-- Membership — links Supabase users to organisations
-- ---------------------------------------------------------------------------
create table if not exists public.organisation_members (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'member', 'admin')),
  created_at timestamptz not null default now(),
  unique (organisation_id, user_id)
);

create index if not exists organisation_members_user_idx on public.organisation_members (user_id);

-- ---------------------------------------------------------------------------
-- user_profiles extensions — org default + JSON prefs (e.g. eInvoicing acting role)
-- ---------------------------------------------------------------------------
alter table public.user_profiles
  add column if not exists default_organisation_id uuid references public.organisations (id) on delete set null;

alter table public.user_profiles
  add column if not exists workspace_prefs jsonb not null default '{}'::jsonb;

comment on column public.user_profiles.workspace_prefs is 'Client/workspace UI prefs: einvoicing_acting_role, etc.';

-- ---------------------------------------------------------------------------
-- Participation — buyer / supplier / funder hats for one organisation
-- ---------------------------------------------------------------------------
create table if not exists public.organisation_participations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  role_type text not null check (role_type in ('buyer', 'supplier', 'funder')),
  status text not null default 'pending' check (status in ('pending', 'active', 'suspended')),
  activated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organisation_id, role_type)
);

create index if not exists organisation_participations_org_idx
  on public.organisation_participations (organisation_id);

comment on table public.organisation_participations is 'Which roles this organisation plays; onboarding can activate per role.';

-- ---------------------------------------------------------------------------
-- Programme enrolments — which capability is active for the org (workspace focus)
-- ---------------------------------------------------------------------------
create table if not exists public.programme_enrolments (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  role_type text not null check (role_type in ('buyer', 'supplier', 'funder')),
  programme_type text not null check (
    programme_type in (
      'einvoicing',
      'invoice_discounting',
      'payables_finance',
      'receivables_finance',
      'network'
    )
  ),
  status text not null default 'draft' check (status in ('draft', 'active', 'paused', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists programme_enrolments_org_idx on public.programme_enrolments (organisation_id);

-- One active programme focus per organisation (launcher switches between programmes)
create unique index if not exists programme_enrolments_one_active_per_org
  on public.programme_enrolments (organisation_id)
  where status = 'active';

comment on table public.programme_enrolments is 'Programme launcher selections; invoice_discounting ties to legacy supplier onboarding.';

-- ---------------------------------------------------------------------------
-- Counterparties — org-to-org relationships (trade graph)
-- ---------------------------------------------------------------------------
create table if not exists public.counterparties (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  counterparty_organisation_id uuid not null references public.organisations (id) on delete cascade,
  relationship_type text not null default 'trade',
  status text not null default 'active' check (status in ('pending', 'active', 'inactive')),
  created_at timestamptz not null default now(),
  unique (organisation_id, counterparty_organisation_id)
);

create index if not exists counterparties_org_idx on public.counterparties (organisation_id);

-- ---------------------------------------------------------------------------
-- eInvoicing — invoices
-- ---------------------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references public.organisations (id) on delete cascade,
  acting_role text not null check (acting_role in ('buyer', 'supplier')),
  counterparty_organisation_id uuid references public.organisations (id) on delete set null,
  invoice_number text not null,
  invoice_date date not null,
  due_date date not null,
  currency text not null default 'USD',
  amount numeric not null check (amount >= 0),
  tax_amount numeric not null default 0 check (tax_amount >= 0),
  total_amount numeric not null check (total_amount >= 0),
  status text not null default 'draft' check (
    status in ('draft', 'submitted', 'under_review', 'accepted', 'rejected', 'paid')
  ),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists invoices_org_idx on public.invoices (organisation_id);
create index if not exists invoices_status_idx on public.invoices (status);

create table if not exists public.invoice_documents (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  file_path text not null,
  document_type text not null default 'attachment',
  uploaded_at timestamptz not null default now()
);

create index if not exists invoice_documents_invoice_idx on public.invoice_documents (invoice_id);

create table if not exists public.invoice_status_history (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  status text not null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists invoice_status_history_invoice_idx on public.invoice_status_history (invoice_id);

-- ---------------------------------------------------------------------------
-- Workspace agent events — separate from `agent_events` (001: supplier case_id log)
-- ---------------------------------------------------------------------------
create table if not exists public.workspace_agent_events (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references public.organisations (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  event_type text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists workspace_agent_events_org_idx
  on public.workspace_agent_events (organisation_id);

comment on table public.workspace_agent_events is 'Org-scoped workspace audit; supplier AG-UI events stay in public.agent_events (case_id).';

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.organisations enable row level security;
alter table public.organisation_members enable row level security;
alter table public.organisation_participations enable row level security;
alter table public.programme_enrolments enable row level security;
alter table public.counterparties enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_documents enable row level security;
alter table public.invoice_status_history enable row level security;
alter table public.workspace_agent_events enable row level security;

-- Helper: orgs the current user belongs to
create or replace function public.user_organisation_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select organisation_id from public.organisation_members where user_id = auth.uid();
$$;

-- organisations
create policy "Members read organisation"
  on public.organisations for select
  using (id in (select public.user_organisation_ids()));

create policy "Members update organisation"
  on public.organisations for update
  using (id in (select public.user_organisation_ids()));

-- organisation_members
create policy "Users read own memberships"
  on public.organisation_members for select
  using (user_id = auth.uid());

create policy "Users insert own membership"
  on public.organisation_members for insert
  with check (user_id = auth.uid());

-- participations / enrolments / counterparties / invoices — same org scope
create policy "Members read participations"
  on public.organisation_participations for select
  using (organisation_id in (select public.user_organisation_ids()));

create policy "Members read programme_enrolments"
  on public.programme_enrolments for select
  using (organisation_id in (select public.user_organisation_ids()));

create policy "Members write programme_enrolments"
  on public.programme_enrolments for insert
  with check (organisation_id in (select public.user_organisation_ids()));

create policy "Members update programme_enrolments"
  on public.programme_enrolments for update
  using (organisation_id in (select public.user_organisation_ids()));

create policy "Members read counterparties"
  on public.counterparties for select
  using (organisation_id in (select public.user_organisation_ids()));

create policy "Members read invoices"
  on public.invoices for select
  using (organisation_id in (select public.user_organisation_ids()));

create policy "Members insert invoices"
  on public.invoices for insert
  with check (organisation_id in (select public.user_organisation_ids()));

create policy "Members update invoices"
  on public.invoices for update
  using (organisation_id in (select public.user_organisation_ids()));

create policy "Members read invoice_documents"
  on public.invoice_documents for select
  using (
    invoice_id in (
      select id from public.invoices where organisation_id in (select public.user_organisation_ids())
    )
  );

create policy "Members insert invoice_documents"
  on public.invoice_documents for insert
  with check (
    invoice_id in (
      select id from public.invoices where organisation_id in (select public.user_organisation_ids())
    )
  );

create policy "Members read invoice_status_history"
  on public.invoice_status_history for select
  using (
    invoice_id in (
      select id from public.invoices where organisation_id in (select public.user_organisation_ids())
    )
  );

create policy "Members insert invoice_status_history"
  on public.invoice_status_history for insert
  with check (
    invoice_id in (
      select id from public.invoices where organisation_id in (select public.user_organisation_ids())
    )
  );

create policy "Members read workspace_agent_events"
  on public.workspace_agent_events for select
  using (
    organisation_id is null or organisation_id in (select public.user_organisation_ids())
  );
