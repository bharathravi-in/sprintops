-- ─────────────────────────────────────────────────────────────────────────
-- SprintOps · Phase 0 · foundation tables + RLS
-- tenants, subscriptions, users, roles, permissions, role_permissions,
-- invitations, activities, audit_logs, settings
-- ─────────────────────────────────────────────────────────────────────────

-- ── tenants ────────────────────────────────────────────────────────────
create table if not exists public.tenants (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  status      text not null default 'trial' check (status in ('active','suspended','trial')),
  plan        text not null default 'starter' check (plan in ('starter','professional','enterprise')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ── subscriptions ──────────────────────────────────────────────────────
create table if not exists public.subscriptions (
  id                 uuid primary key default gen_random_uuid(),
  tenant_id          uuid not null references public.tenants(id) on delete cascade,
  plan               text not null check (plan in ('starter','professional','enterprise')),
  status             text not null default 'active',
  seats              int,
  current_period_end timestamptz,
  external_ref       text,               -- Stripe subscription id (Phase 7)
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index if not exists idx_subscriptions_tenant on public.subscriptions(tenant_id);

-- ── users (app profile; credentials live in auth.users) ──────────────────
create table if not exists public.users (
  id                   uuid primary key references auth.users(id) on delete cascade,
  tenant_id            uuid not null references public.tenants(id) on delete cascade,
  email                text not null,
  full_name            text not null,
  role                 text not null check (role in
                         ('platform_owner','client_admin','scrum_master','tech_lead',
                          'team_lead','developer','qa','stakeholder')),
  reporting_manager_id uuid references public.users(id) on delete set null,
  department_id        uuid,             -- FK added in Phase 1 with departments
  is_active            boolean not null default true,
  email_verified_at    timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (tenant_id, email)
);
create index if not exists idx_users_tenant on public.users(tenant_id);
create index if not exists idx_users_manager on public.users(reporting_manager_id);

-- ── roles & permissions (mirror @sprintops/shared rbac matrix) ───────────
create table if not exists public.roles (
  key         text primary key,
  label       text not null
);

create table if not exists public.permissions (
  key         text primary key,         -- e.g. 'features:manage'
  module      text not null,
  access      text not null
);

create table if not exists public.role_permissions (
  role_key       text not null references public.roles(key) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  primary key (role_key, permission_key)
);

-- ── invitations ──────────────────────────────────────────────────────────
create table if not exists public.invitations (
  id                   uuid primary key default gen_random_uuid(),
  tenant_id            uuid not null references public.tenants(id) on delete cascade,
  email                text not null,
  role                 text not null,
  full_name            text,
  reporting_manager_id uuid references public.users(id) on delete set null,
  department_id        uuid,
  invited_by           uuid references public.users(id) on delete set null,
  status               text not null default 'pending' check (status in ('pending','accepted','revoked')),
  token                uuid not null default gen_random_uuid(),
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index if not exists idx_invitations_tenant on public.invitations(tenant_id);

-- ── activities (feature-lifecycle timeline) ──────────────────────────────
create table if not exists public.activities (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references public.tenants(id) on delete cascade,
  actor_id     uuid references public.users(id) on delete set null,
  entity_type  text not null,           -- 'feature','sprint','project',…
  entity_id    uuid,
  action       text not null,           -- 'created','assigned','checklist_updated',…
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists idx_activities_tenant_entity on public.activities(tenant_id, entity_type, entity_id);

-- ── audit_logs (security/compliance; append-only) ────────────────────────
create table if not exists public.audit_logs (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references public.tenants(id) on delete cascade,
  actor_id     uuid,
  action       text not null,
  target       text,
  ip           inet,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index if not exists idx_audit_tenant on public.audit_logs(tenant_id, created_at desc);

-- ── settings (per-tenant key/value) ──────────────────────────────────────
create table if not exists public.settings (
  tenant_id    uuid not null references public.tenants(id) on delete cascade,
  key          text not null,
  value        jsonb not null default '{}'::jsonb,
  updated_at   timestamptz not null default now(),
  primary key (tenant_id, key)
);

-- ── updated_at triggers ──────────────────────────────────────────────────
create trigger trg_tenants_updated       before update on public.tenants       for each row execute function public.set_updated_at();
create trigger trg_subscriptions_updated before update on public.subscriptions for each row execute function public.set_updated_at();
create trigger trg_users_updated          before update on public.users          for each row execute function public.set_updated_at();
create trigger trg_invitations_updated    before update on public.invitations    for each row execute function public.set_updated_at();

-- ── Row Level Security ────────────────────────────────────────────────────
-- Every tenant-scoped table: rows are visible/mutable only within the caller's
-- tenant. The service-role key (used by auth bootstrap + jobs) bypasses RLS.
alter table public.tenants         enable row level security;
alter table public.subscriptions   enable row level security;
alter table public.users           enable row level security;
alter table public.invitations     enable row level security;
alter table public.activities      enable row level security;
alter table public.audit_logs      enable row level security;
alter table public.settings        enable row level security;

-- tenants: a caller sees only their own tenant row.
create policy tenant_self_select on public.tenants
  for select using (id = public.current_tenant_id());

-- Generic tenant isolation policy applied to the tenant-scoped tables.
create policy tenant_isolation_users on public.users
  for all using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

create policy tenant_isolation_subscriptions on public.subscriptions
  for all using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

create policy tenant_isolation_invitations on public.invitations
  for all using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

create policy tenant_isolation_activities on public.activities
  for all using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

-- audit_logs: read within tenant; writes go through service role only.
create policy tenant_read_audit on public.audit_logs
  for select using (tenant_id = public.current_tenant_id());

create policy tenant_isolation_settings on public.settings
  for all using (tenant_id = public.current_tenant_id())
  with check (tenant_id = public.current_tenant_id());

-- ── seed static RBAC rows ────────────────────────────────────────────────
insert into public.roles (key, label) values
  ('platform_owner','Platform Owner'),
  ('client_admin','Client Admin'),
  ('scrum_master','Scrum Master'),
  ('tech_lead','Technology Lead'),
  ('team_lead','Team Lead'),
  ('developer','Developer'),
  ('qa','QA'),
  ('stakeholder','Stakeholder')
on conflict (key) do nothing;
