# Phase 0 — Foundation (status & runbook)

**Goal:** a user can register a tenant, log in, invite a teammate with a role, and every mutation is audited under strict tenant isolation.

## What's scaffolded

| Area | Location | State |
|---|---|---|
| Monorepo (pnpm workspaces) | root | ✅ |
| Shared types + Zod + RBAC matrix | `packages/shared/src` | ✅ |
| Express app + middleware backbone | `apps/api/src` | ✅ |
| Auth (register/login/refresh/me/invite) | `apps/api/src/auth` | ✅ (email verify + reset = TODO) |
| Tenant/auth context + RBAC guard + validation | `apps/api/src/middleware` | ✅ |
| P0 migrations + RLS | `supabase/migrations` | ✅ |
| React app (Vite + MUI + TanStack + RHF) | `apps/web/src` | ✅ |
| Auth UI + protected routing | `apps/web/src/pages`, `routes` | ✅ |
| Seed demo tenant | `apps/api/src/scripts/seed.ts` | ✅ |

## Multi-tenancy & RLS design

- Identity/credentials live in **Supabase Auth**; the app JWT (our secret) carries `tenant_id` + `role`.
- `tenant_id` + `role` are also stamped into the Supabase user's **`app_metadata`**, so they appear in `auth.jwt()` claims and Postgres RLS policies (`current_tenant_id()`, `current_user_role()` in `0001_helpers.sql`) enforce isolation.
- **Service-role** client (`supabaseAdmin`) is used ONLY for auth bootstrap + background jobs and bypasses RLS. The tenant-scoped request path uses `tenantClient(token)` so RLS applies.

## Runbook

```bash
pnpm install
cp .env.example .env                # fill Supabase URL + keys + JWT secrets
supabase start                      # or point at a hosted project
pnpm db:migrate                     # applies supabase/migrations
pnpm seed                           # demo tenant: admin@ / lead@ / dev@acme.test  (pw SprintOps123!)
pnpm dev                            # api :4000, web :5173
```

## Exit-criteria verification

1. **Register → login → invite:** register a company at `/register`, then POST `/api/auth/invitations` as the admin to invite a `developer`.
2. **Tenant isolation (primary security gate):** seed two tenants; obtain a Supabase session token for a user in Tenant A; using `tenantClient(tokenA)`, `select * from users` and `from projects` — assert **zero** Tenant B rows returned. The test must **fail closed** (deny by default). This becomes an automated Supertest/pgTAP test before Phase 1.
3. **Audit trail:** assert an `audit_logs` / `activities` row is written on register + invite.

## Known TODOs before Phase 1

- Email verification + forgot/reset flows (wire Supabase email or SMTP).
- Shared mutation hook that writes `activities` + `audit_logs` automatically.
- Automated cross-tenant RLS test in CI.
- BullMQ queue + worker bootstrap (invite email is currently a TODO in `auth.service.ts`).
