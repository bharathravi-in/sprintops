-- ─────────────────────────────────────────────────────────────────────────
-- SprintOps · Phase 1 polish · issue types on features (Jira-style)
-- ─────────────────────────────────────────────────────────────────────────
alter table public.features
  add column if not exists type text not null default 'task'
    check (type in ('task', 'story', 'bug', 'epic'));

create index if not exists idx_features_type on public.features(tenant_id, type);
