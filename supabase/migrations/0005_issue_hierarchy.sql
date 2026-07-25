-- ─────────────────────────────────────────────────────────────────────────
-- SprintOps · Phase 1 polish · Jira-style issue hierarchy
--   Epic → (Story | Task | Bug) → Subtask
-- ─────────────────────────────────────────────────────────────────────────

-- Allow 'subtask' as an issue type.
alter table public.features
  drop constraint if exists features_type_check;
alter table public.features
  add constraint features_type_check
    check (type in ('epic', 'story', 'task', 'bug', 'subtask'));

-- Parent link: stories/tasks/bugs may sit under an epic; subtasks under an issue.
alter table public.features
  add column if not exists parent_id uuid references public.features(id) on delete set null;

create index if not exists idx_features_parent on public.features(parent_id);
