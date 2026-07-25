-- ─────────────────────────────────────────────────────────────────────────
-- SprintOps · Phase 2 · collaboration: comments + notifications
-- ─────────────────────────────────────────────────────────────────────────

-- ── comments (feature discussion, @mentions, resolve/pin) ────────────────
create table if not exists public.comments (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references public.tenants(id) on delete cascade,
  feature_id   uuid not null references public.features(id) on delete cascade,
  author_id    uuid not null references public.users(id) on delete cascade,
  body         text not null,
  mentions     uuid[] not null default '{}',        -- mentioned user ids
  is_resolved  boolean not null default false,
  is_pinned    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists idx_comments_feature on public.comments(tenant_id, feature_id, created_at);

-- ── notifications (in-app inbox) ──────────────────────────────────────────
create table if not exists public.notifications (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references public.tenants(id) on delete cascade,
  user_id      uuid not null references public.users(id) on delete cascade,  -- recipient
  actor_id     uuid references public.users(id) on delete set null,
  kind         text not null,            -- 'mention' | 'assignment' | 'comment' | 'blocker' | …
  title        text not null,
  body         text,
  entity_type  text,                     -- 'feature' | 'standup' | …
  entity_id    uuid,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index if not exists idx_notifications_user
  on public.notifications(tenant_id, user_id, created_at desc);
create index if not exists idx_notifications_unread
  on public.notifications(user_id) where read_at is null;

create trigger trg_comments_updated before update on public.comments
  for each row execute function public.set_updated_at();

-- ── RLS ───────────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['comments', 'notifications'] loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists tenant_isolation_%1$s on public.%1$s;', t);
    execute format(
      'create policy tenant_isolation_%1$s on public.%1$s
         for all using (tenant_id = public.current_tenant_id())
         with check (tenant_id = public.current_tenant_id());', t);
  end loop;
end $$;
