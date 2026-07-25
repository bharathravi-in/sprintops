-- ─────────────────────────────────────────────────────────────────────────
-- SprintOps · Daily Standups (sprint-scoped team meetings)
--   standup            → one meeting per sprint per day, with a reference id
--   standup_entries    → each attendee's Yesterday / Today / Blockers
-- ─────────────────────────────────────────────────────────────────────────

create table if not exists public.standups (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references public.tenants(id) on delete cascade,
  project_id     uuid not null references public.projects(id) on delete cascade,
  sprint_id      uuid not null references public.sprints(id) on delete cascade,
  standup_date   date not null default current_date,
  reference      text not null,                    -- e.g. "SU-PAY-20260725"
  status         text not null default 'active'
                   check (status in ('scheduled', 'active', 'completed')),
  facilitator_id uuid references public.users(id) on delete set null,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (sprint_id, standup_date)
);
create index if not exists idx_standups_project_date on public.standups(tenant_id, project_id, standup_date desc);

create table if not exists public.standup_entries (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  standup_id  uuid not null references public.standups(id) on delete cascade,
  user_id     uuid not null references public.users(id) on delete cascade,
  yesterday   text,
  today       text,
  blockers    text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (standup_id, user_id)
);
create index if not exists idx_standup_entries_standup on public.standup_entries(standup_id);

create trigger trg_standups_updated        before update on public.standups        for each row execute function public.set_updated_at();
create trigger trg_standup_entries_updated before update on public.standup_entries for each row execute function public.set_updated_at();

-- Row Level Security: tenant isolation.
do $$
declare t text;
begin
  foreach t in array array['standups', 'standup_entries'] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists tenant_isolation_%1$s on public.%1$s;', t);
    execute format(
      'create policy tenant_isolation_%1$s on public.%1$s
         for all using (tenant_id = public.current_tenant_id())
         with check (tenant_id = public.current_tenant_id());', t);
  end loop;
end $$;
