# SprintOps — Full Build Plan (Phased, End-to-End)

> **Engineering Delivery Platform for Modern Teams** — developer *execution* management, not just issue tracking.

## Product wedge

Jira, Linear, ClickUp, and Azure DevOps track *tickets*. SprintOps targets **execution**: who owns which feature, is the technical checklist done, what did each developer do today, is the sprint healthy, are we shipping. Wedge = *feature-level execution + reusable technical checklists + daily developer accountability + engineering delivery metrics (DORA)*, in a fast, keyboard-first, AI-assisted UX.

| Incumbent | Gap we exploit |
|---|---|
| Jira | Heavy, ticket-centric, no first-class technical checklist or daily engineering tracker |
| Linear | Not execution/checklist oriented; light on team hierarchy & engineering ops |
| ClickUp | Generic PM, not engineering-native; no DORA/technical delivery focus |
| Azure DevOps | Complex UX, weak on people/hierarchy & daily execution visibility |

## Enriched feature set

Original requirement retained in full; market-competitive additions marked ➕.

- **Execution core:** Features (rich metadata + PR/branch/build/deploy links), stories/sub-tasks, technical checklists + reusable templates, daily tracker, sprints, projects. ➕ List / Kanban / Timeline-Gantt / Roadmap / Calendar views, ➕ WIP limits, ➕ ⌘K command palette.
- **People & planning:** Hierarchy, roles, reporting managers, departments. ➕ Skill matrix & capacity planning, ➕ dependency graph, ➕ releases & milestones, ➕ OKRs/goals, leave & holidays in capacity.
- **Collaboration:** Comments (mentions/emoji/attachments/resolve/pin), activity timeline, notifications, file manager, meeting notes. ➕ Realtime presence, ➕ global + semantic search + saved views, ➕ guest/stakeholder access.
- **Metrics:** Sprint report, velocity, burndown, developer/lead/feature reports, cycle/lead time. ➕ DORA (Deploy Freq, Lead Time, Change Failure Rate, MTTR), ➕ flow metrics + sprint health score, ➕ workload/burnout signals + kudos.
- **Automation & extensibility:** ➕ Rules engine, ➕ custom fields & workflow builder, ➕ webhook + public API, ➕ importers (Jira/Linear/Azure), Git integration (GitHub/GitLab/Bitbucket/Azure) + ➕ CI/CD sync, ➕ Slack/Teams two-way.
- **AI (premium):** Generate checklist / acceptance criteria / estimate; sprint health; workload prediction; daily/sprint summaries; risk & duplicate detection; code-review suggestions; meeting minutes. ➕ Auto-standup from git, ➕ scope-creep detection, ➕ NL query, ➕ semantic dedup (pgvector).
- **Enterprise & SaaS:** Subscriptions/billing/plans/usage, RBAC, audit logs. ➕ SSO (SAML/OIDC) + SCIM, ➕ white-labeling, ➕ approval workflows, ➕ risk register, ➕ knowledge base, ➕ retention/compliance, ➕ mobile PWA.

## Architecture

```
React 19 + TS (Vite) ─ MUI, TanStack Query, RHF+Zod, AG Grid, Chart.js, React DnD, Framer Motion
        │  REST + WebSocket
Node.js + Express (TS) ─ Service layer ─ Repository layer
        │
Supabase: PostgreSQL (RLS) · Auth · Storage · Realtime
Redis + BullMQ (notifications, digests, AI jobs, git sync, analytics snapshots)
Socket.io (realtime fan-out) · Provider webhooks (Git/CI/Slack)
```

**Cross-cutting foundations (Phase 0):** `tenant_id` on every table + Postgres RLS; tenant resolved from JWT via API middleware; central RBAC (roles → permissions) enforced in middleware *and* RLS; `audit_logs` + `activities` via a shared mutation hook; Zod schemas in `packages/shared` reused by client & server; BullMQ jobs incl. nightly `analytics_snapshots`; Vitest + Supertest + Playwright; CI = lint + typecheck + test.

## Data model by phase

- **P0:** tenants, subscriptions, users, roles, permissions, role_permissions, settings, audit_logs, activities, invitations
- **P1:** departments, teams, team_members, projects, sprints, features, feature_assignments, checklist_templates, checklist_template_items, feature_checklists, daily_updates
- **P2:** comments, attachments, notifications, meeting_notes, saved_views ➕
- **P3:** analytics_snapshots, deployments ➕, incidents ➕
- **P4:** skills, user_skills ➕, feature_dependencies ➕, releases ➕, milestones ➕, objectives/key_results ➕, leave_management, holidays
- **P5:** repositories, pull_requests, ci_runs ➕, integrations ➕, webhooks ➕, automation_rules ➕, custom_fields ➕, custom_field_values ➕
- **P6:** ai_jobs ➕, embeddings ➕ (pgvector)
- **P7:** risk_register ➕, approvals ➕, kb_articles ➕, time_logs, billing/usage, SSO config

## Phased roadmap (sequence, not fixed dates)

| Phase | Scope | Exit criteria |
|---|---|---|
| **0 Foundation** | Monorepo, shared Zod types, Express skeleton, Supabase + P0 migrations, RLS + tenant middleware, Auth (register/login/verify/reset/refresh/invite), RBAC + permission matrix, design system, CI, seed | Register tenant → login → invite teammate with role; every mutation audited under strict tenant isolation (cross-tenant test must fail closed) |
| **1 Core Execution Loop (MVP)** | Departments/teams + hierarchy, projects, sprints, features (full metadata), assignment, checklist templates + per-feature checklists, daily tracker, tech-lead dashboard; ➕ List + Kanban, ➕ ⌘K | Tech lead: project→sprint→feature→template→assign; developer updates checklist + daily update; reflected on board + dashboard |
| **2 Collaboration** | Comments, activity timeline, notifications (in-app + email digests), file manager, meeting notes; ➕ realtime, ➕ global search + saved views | @-mention fires realtime + email; timeline shows lifecycle; search finds features/comments |
| **3 Reporting & DORA** | Sprint/velocity/burndown, dev/lead/feature reports, cycle/lead time, analytics dashboard (nightly snapshots); ➕ DORA, ➕ flow metrics + health score | Read-only dashboard shows velocity, burndown, 4 DORA metrics from real data |
| **4 Planning & Capacity** | ➕ Skill matrix, ➕ capacity planning (net of leave), ➕ dependency graph, ➕ releases/milestones, ➕ OKRs, calendar | Sprint planning shows per-dev capacity, flags over-allocation & blocking deps |
| **5 Integrations** | Git PR/branch/commit + ➕ CI status, ➕ Slack/Teams, ➕ webhook + public API, ➕ rules engine, ➕ custom fields/workflow builder, ➕ importers | PR merge auto-checks checklist via rule + posts Slack; Jira import lands features |
| **6 AI (premium)** | Checklist/criteria/estimate gen, sprint health, workload prediction, summaries, risk/duplicate detection; ➕ auto-standup, ➕ scope-creep, ➕ NL query + semantic dedup | One-click checklist + criteria; AI sprint summary; duplicate flag — all plan-gated async jobs |
| **7 Enterprise & Monetization** | Subscriptions/billing/usage + plan gating, ➕ SSO/SCIM, ➕ white-label, ➕ approvals, ➕ risk register, ➕ KB, ➕ timesheets, audit export/retention | Self-serve onto Professional, graceful AI limit, Enterprise SSO on branded subdomain |
| **8 Scale & Polish** | Perf/indexes/caching, ➕ mobile PWA, observability, a11y/i18n, load testing | Fast dashboards at 10+ realistic tenants; PWA daily updates |

## SaaS plans & gating

- **Starter:** 10 users, 2 projects, basic reports.
- **Professional:** unlimited projects, AI, sprint analytics, Git integration.
- **Enterprise:** SSO/SCIM, custom domain, API access, advanced RBAC, audit logs, white-label, SLA.

Centralized `plan_features` map checked in API middleware + reflected in UI feature flags.

## Verification (per phase, real data)

1. `pnpm seed` demo tenant; `pnpm dev` runs web + api.
2. **P0 gate:** automated cross-tenant test — Tenant A cannot read Tenant B (RLS + API), fails closed.
3. **P1:** Playwright E2E of the full MVP loop.
4. **P2:** two sessions, @-mention live + email enqueued.
5. **P3:** unit tests for velocity/burndown/cycle-time/DORA math on fixtures.
6. **P5:** simulated GitHub webhook → rule → Slack; sample Jira import.
7. **P6:** model stubbed; assert output shapes + plan gating.
8. **P7:** plan-limit enforcement + SSO on branded subdomain.
9. **CI:** lint + typecheck + unit + API green per PR; E2E on main.

## Assumptions to confirm during build

Stripe (billing), Claude via Anthropic API (AI), Vite + pnpm, GitHub first for Git integration (OAuth-app vs PAT TBD).
