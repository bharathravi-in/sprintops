-- ─────────────────────────────────────────────────────────────────────────
-- SprintOps · Phase 0 · shared helpers for multi-tenant RLS
-- ─────────────────────────────────────────────────────────────────────────
-- Every tenant-scoped table is guarded by RLS. Policies compare the row's
-- tenant_id against the tenant claim carried in the caller's JWT.
--
-- The tenant_id is stored in the Supabase user's app_metadata at provisioning
-- time, so it is embedded in `auth.jwt()` and readable inside policies.

-- current_tenant_id(): the tenant the caller belongs to (NULL if unauthenticated).
create or replace function public.current_tenant_id()
returns uuid
language sql
stable
as $$
  select nullif(
    coalesce(
      current_setting('request.jwt.claims', true)::jsonb -> 'app_metadata' ->> 'tenant_id',
      current_setting('request.jwt.claims', true)::jsonb ->> 'tenant_id'
    ),
    ''
  )::uuid;
$$;

-- current_user_role(): the caller's app role (NULL if unauthenticated).
create or replace function public.current_user_role()
returns text
language sql
stable
as $$
  select nullif(
    coalesce(
      current_setting('request.jwt.claims', true)::jsonb -> 'app_metadata' ->> 'role',
      current_setting('request.jwt.claims', true)::jsonb ->> 'role'
    ),
    ''
  );
$$;

-- Auto-maintain updated_at on row changes.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
