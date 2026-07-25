-- ─────────────────────────────────────────────────────────────────────────
-- SprintOps · Phase 1 · core execution loop
-- departments, teams, team_members, projects, sprints, features,
-- feature_assignments, checklist_templates, checklist_template_items,
-- feature_checklists, daily_updates  (+ RLS + triggers)
-- ─────────────────────────────────────────────────────────────────────────

-- ── departments ──────────────────────────────────────────────────────────
create table if not exists public.departments (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  name        text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_departments_tenant on public.departments(tenant_id);

-- Wire the FK deferred in Phase 0.
alter table public.users
  drop constraint if exists fk_users_department,
  add constraint fk_users_department
    foreign key (department_id) references public.departments(id) on delete set null;

-- ── teams & membership (hierarchy) ───────────────────────────────────────
create table if not exists public.teams (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references public.tenants(id) on delete cascade,
  name          text not null,
  lead_id       uuid references public.users(id) on delete set null,
  department_id uuid references public.departments(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_teams_tenant on public.teams(tenant_id);

create table if not exists public.team_members (
  tenant_id  uuid not null references public.tenants(id) on delete cascade,
  team_id    uuid not null references public.teams(id) on delete cascade,
  user_id    uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
create index if not exists idx_team_members_tenant on public.team_members(tenant_id);

-- ── projects ──────────────────────────────────────────────────────────────
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references public.tenants(id) on delete cascade,
  name         text not null,
  key          text not null,                       -- short code, e.g. "WEB"
  description  text,
  repository   text,
  technology   text[] not null default '{}',
  environment  text,
  status       text not null default 'active'
                 check (status in ('planning','active','on_hold','completed','archived')),
  priority     text not null default 'medium'
                 check (priority in ('low','medium','high','critical')),
  lead_id      uuid references public.users(id) on delete set null,
  created_by   uuid references public.users(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (tenant_id, key)
);
create index if not exists idx_projects_tenant on public.projects(tenant_id);

-- ── sprints ──────────────────────────────────────────────────────────────
create table if not exists public.sprints (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references public.tenants(id) on delete cascade,
  project_id       uuid not null references public.projects(id) on delete cascade,
  name             text not null,
  goal             text,
  start_date       date,
  end_date         date,
  capacity_points  numeric,
  status           text not null default 'planned'
                     check (status in ('planned','active','completed')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists idx_sprints_tenant_project on public.sprints(tenant_id, project_id);

-- ── features (heart of the product) ──────────────────────────────────────
create table if not exists public.features (
  id                  uuid primary key default gen_random_uuid(),
  tenant_id           uuid not null references public.tenants(id) on delete cascade,
  project_id          uuid not null references public.projects(id) on delete cascade,
  sprint_id           uuid references public.sprints(id) on delete set null,
  feature_key         text,                          -- e.g. "WEB-14"
  title               text not null,
  description         text,
  acceptance_criteria text,
  status              text not null default 'backlog'
                        check (status in ('backlog','todo','in_progress','in_review','qa','done','blocked')),
  priority            text not null default 'medium'
                        check (priority in ('low','medium','high','critical')),
  complexity          text check (complexity in ('xs','s','m','l','xl')),
  story_points        numeric,
  estimated_hours     numeric,
  actual_hours        numeric,
  module              text,
  assignee_id         uuid references public.users(id) on delete set null,
  reviewer_id         uuid references public.users(id) on delete set null,
  start_date          date,
  due_date            date,
  repository          text,
  branch              text,
  pr_link             text,
  build_url           text,
  deployment_url      text,
  position            double precision not null default 0,   -- board ordering
  created_by          uuid references public.users(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index if not exists idx_features_tenant_project on public.features(tenant_id, project_id);
create index if not exists idx_features_sprint on public.features(sprint_id);
create index if not exists idx_features_assignee on public.features(assignee_id);
create index if not exists idx_features_status on public.features(tenant_id, status);

-- ── feature_assignments (extra collaborators beyond assignee/reviewer) ───
create table if not exists public.feature_assignments (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  feature_id  uuid not null references public.features(id) on delete cascade,
  user_id     uuid not null references public.users(id) on delete cascade,
  role        text not null default 'collaborator'
                check (role in ('assignee','reviewer','collaborator')),
  created_at  timestamptz not null default now(),
  unique (feature_id, user_id, role)
);
create index if not exists idx_feature_assignments_tenant on public.feature_assignments(tenant_id);

-- ── checklist templates (reusable) ───────────────────────────────────────
create table if not exists public.checklist_templates (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  name        text not null,
  tech        text,                                   -- react / node / flutter …
  description text,
  created_by  uuid references public.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_checklist_templates_tenant on public.checklist_templates(tenant_id);

create table if not exists public.checklist_template_items (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  template_id uuid not null references public.checklist_templates(id) on delete cascade,
  label       text not null,
  position    double precision not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists idx_checklist_template_items_tpl on public.checklist_template_items(template_id);

-- ── per-feature checklist items ──────────────────────────────────────────
create table if not exists public.feature_checklists (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  feature_id  uuid not null references public.features(id) on delete cascade,
  label       text not null,
  is_done     boolean not null default false,
  done_by     uuid references public.users(id) on delete set null,
  done_at     timestamptz,
  position    double precision not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_feature_checklists_feature on public.feature_checklists(feature_id);

-- ── daily tracker ────────────────────────────────────────────────────────
create table if not exists public.daily_updates (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references public.tenants(id) on delete cascade,
  user_id       uuid not null references public.users(id) on delete cascade,
  feature_id    uuid references public.features(id) on delete set null,
  update_date   date not null default current_date,
  hours_worked  numeric,
  completed     text,
  pending       text,
  blockers      text,
  tomorrow_plan text,
  attachments   jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_daily_updates_user_date on public.daily_updates(tenant_id, user_id, update_date desc);
create index if not exists idx_daily_updates_feature on public.daily_updates(feature_id);

-- ── updated_at triggers ──────────────────────────────────────────────────
create trigger trg_departments_updated         before update on public.departments         for each row execute function public.set_updated_at();
create trigger trg_teams_updated                before update on public.teams                for each row execute function public.set_updated_at();
create trigger trg_projects_updated             before update on public.projects             for each row execute function public.set_updated_at();
create trigger trg_sprints_updated              before update on public.sprints              for each row execute function public.set_updated_at();
create trigger trg_features_updated             before update on public.features             for each row execute function public.set_updated_at();
create trigger trg_checklist_templates_updated  before update on public.checklist_templates  for each row execute function public.set_updated_at();
create trigger trg_feature_checklists_updated   before update on public.feature_checklists   for each row execute function public.set_updated_at();
create trigger trg_daily_updates_updated        before update on public.daily_updates        for each row execute function public.set_updated_at();

-- ── Row Level Security: tenant isolation on every table ──────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'departments','teams','team_members','projects','sprints','features',
    'feature_assignments','checklist_templates','checklist_template_items',
    'feature_checklists','daily_updates'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists tenant_isolation_%1$s on public.%1$s;', t);
    execute format(
      'create policy tenant_isolation_%1$s on public.%1$s
         for all using (tenant_id = public.current_tenant_id())
         with check (tenant_id = public.current_tenant_id());', t);
  end loop;
end $$;
