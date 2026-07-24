# SprintOps

> **Engineering Delivery Platform for Modern Teams** — developer *execution* management, not just issue tracking.

SprintOps manages **features, technical checklists, daily engineering updates, sprint health, team hierarchy, and delivery metrics (DORA)** as a multi-tenant SaaS. It sits between Jira, Linear, ClickUp, and Azure DevOps but focuses on what engineering managers and tech leads actually struggle with: **execution and accountability**.

The full phased build plan lives at `docs/BUILD_PLAN.md`.

## Monorepo layout

```
apps/
  web/        React 19 + TS (Vite, MUI, TanStack Query, RHF+Zod, AG Grid, Chart.js)
  api/        Node.js + Express (TS), service + repository layers
packages/
  shared/     Shared TS types + Zod schemas (imported by web & api)
docs/         Build plan & architecture
supabase/     Postgres migrations (RLS), seed
```

## Stack

- **Frontend:** React 19, TypeScript, React Router, Material UI, TanStack Query, React Hook Form, Zod, Framer Motion, AG Grid, Chart.js, React DnD
- **Backend:** Node.js, Express, Supabase JS SDK, JWT, Redis, BullMQ, Socket.io, Multer
- **Data:** Supabase PostgreSQL (Row Level Security), Realtime, Storage

## Getting started

```bash
pnpm install
cp .env.example .env         # fill in Supabase + secrets
pnpm db:migrate              # apply migrations to your Supabase project
pnpm seed                    # create a demo tenant with roles/users/project
pnpm dev                     # run web + api
```

## API documentation (Swagger / OpenAPI)

The API self-documents. With the API running:

- **Swagger UI:** http://localhost:4000/api/docs
- **Raw OpenAPI 3.0 spec:** http://localhost:4000/api/docs.json
- The API root (`/`) redirects to the docs.

The spec is **generated from the shared Zod schemas** in `@sprintops/shared`
(`apps/api/src/docs/openapi.ts`), so documentation never drifts from runtime
validation. Each new module registers its paths there as phases land.

## Multi-tenancy

Every table carries `tenant_id` and is protected by Postgres **Row Level Security**. The tenant is resolved from the JWT and set per-request; a cross-tenant access test (Tenant A must not read Tenant B) is the primary security gate.

## Development phases

Delivery is sequenced into independently shippable phases (see `docs/BUILD_PLAN.md`):

| Phase | Theme |
|---|---|
| 0 | Foundation — auth, multi-tenant RLS, RBAC, CI |
| 1 | Core execution loop (MVP) — projects, sprints, features, checklists, daily tracker, dashboard |
| 2 | Collaboration — comments, notifications, realtime, search |
| 3 | Reporting, analytics & DORA |
| 4 | Planning & capacity — skills, dependencies, releases, OKRs |
| 5 | Integrations & extensibility platform |
| 6 | AI features (premium) |
| 7 | Enterprise & SaaS monetization |
| 8 | Scale & polish |
