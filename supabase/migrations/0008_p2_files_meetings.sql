-- ─────────────────────────────────────────────────────────────────────────
-- SprintOps · Phase 2 · file attachments + meeting notes
-- ─────────────────────────────────────────────────────────────────────────

-- ── attachments (files stored in Supabase Storage; rows are the index) ────
create table if not exists public.attachments (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references public.tenants(id) on delete cascade,
  feature_id   uuid references public.features(id) on delete cascade,
  uploaded_by  uuid references public.users(id) on delete set null,
  file_name    text not null,
  storage_path text not null,          -- object key inside the bucket
  mime_type    text,
  size_bytes   bigint,
  kind         text not null default 'file'
                 check (kind in ('file', 'image', 'link')),
  url          text,                   -- for kind='link' (Figma, docs, …)
  created_at   timestamptz not null default now()
);
create index if not exists idx_attachments_feature on public.attachments(tenant_id, feature_id);

-- ── meeting notes (planning / review / retro / other) ─────────────────────
create table if not exists public.meeting_notes (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  project_id  uuid not null references public.projects(id) on delete cascade,
  sprint_id   uuid references public.sprints(id) on delete set null,
  kind        text not null default 'other'
                check (kind in ('planning', 'review', 'retro', 'other')),
  title       text not null,
  meeting_date date not null default current_date,
  attendees   uuid[] not null default '{}',
  agenda      text,
  notes       text,
  action_items text,
  created_by  uuid references public.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_meeting_notes_project
  on public.meeting_notes(tenant_id, project_id, meeting_date desc);

create trigger trg_meeting_notes_updated before update on public.meeting_notes
  for each row execute function public.set_updated_at();

-- ── RLS ───────────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['attachments', 'meeting_notes'] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists tenant_isolation_%1$s on public.%1$s;', t);
    execute format(
      'create policy tenant_isolation_%1$s on public.%1$s
         for all using (tenant_id = public.current_tenant_id())
         with check (tenant_id = public.current_tenant_id());', t);
  end loop;
end $$;
