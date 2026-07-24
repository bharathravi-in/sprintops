/**
 * RBAC — single source of truth for roles, permission scopes, and the
 * permission matrix. Enforced in BOTH the API middleware and Postgres RLS.
 * Keep this file authoritative; the DB `roles`/`permissions` seed derives from it.
 */

export const ROLES = [
  'platform_owner',
  'client_admin',
  'scrum_master',
  'tech_lead',
  'team_lead',
  'developer',
  'qa',
  'stakeholder',
] as const;

export type Role = (typeof ROLES)[number];

/** Modules guarded by the permission matrix. */
export const MODULES = [
  'clients',
  'users',
  'projects',
  'features',
  'checklist',
  'daily_tracker',
  'reports',
] as const;

export type Module = (typeof MODULES)[number];

/**
 * Access level for a (role, module) pair.
 * - none:    no access
 * - view:    read-only
 * - own:     read/write only rows the user owns or is assigned to
 * - limited: scoped write (e.g. only reporting developers / own team)
 * - manage:  full read/write within the tenant/team scope
 * - all:     unrestricted across tenants (platform-level)
 */
export const ACCESS_LEVELS = ['none', 'view', 'own', 'limited', 'manage', 'all'] as const;
export type Access = (typeof ACCESS_LEVELS)[number];

const ORDER: Record<Access, number> = {
  none: 0,
  view: 1,
  own: 2,
  limited: 3,
  manage: 4,
  all: 5,
};

/**
 * Permission matrix. Mirrors the product requirement grid.
 * Reports/Users scoping (Client/Team/Own/QA) is represented as an access
 * level here and further narrowed by tenant/team predicates at query time.
 */
export const PERMISSION_MATRIX: Record<Role, Record<Module, Access>> = {
  platform_owner: {
    clients: 'all',
    users: 'all',
    projects: 'all',
    features: 'view',
    checklist: 'view',
    daily_tracker: 'view',
    reports: 'all',
  },
  client_admin: {
    clients: 'none',
    users: 'manage',
    projects: 'manage',
    features: 'view',
    checklist: 'view',
    daily_tracker: 'view',
    reports: 'manage',
  },
  scrum_master: {
    clients: 'none',
    users: 'none',
    projects: 'manage',
    features: 'manage',
    checklist: 'view',
    daily_tracker: 'view',
    reports: 'manage',
  },
  tech_lead: {
    clients: 'none',
    users: 'limited',
    projects: 'manage',
    features: 'manage',
    checklist: 'manage',
    daily_tracker: 'view',
    reports: 'manage',
  },
  team_lead: {
    clients: 'none',
    users: 'limited',
    projects: 'view',
    features: 'manage',
    checklist: 'manage',
    daily_tracker: 'view',
    reports: 'manage',
  },
  developer: {
    clients: 'none',
    users: 'none',
    projects: 'view',
    features: 'own',
    checklist: 'own',
    daily_tracker: 'own',
    reports: 'own',
  },
  qa: {
    clients: 'none',
    users: 'none',
    projects: 'view',
    features: 'view',
    checklist: 'view',
    daily_tracker: 'view',
    reports: 'view',
  },
  stakeholder: {
    clients: 'none',
    users: 'none',
    projects: 'view',
    features: 'view',
    checklist: 'view',
    daily_tracker: 'view',
    reports: 'view',
  },
};

/** Returns true if `role` has at least `required` access to `module`. */
export function can(role: Role, module: Module, required: Access): boolean {
  const granted = PERMISSION_MATRIX[role][module];
  return ORDER[granted] >= ORDER[required];
}

/** Platform-level roles operate above a single tenant. */
export function isPlatformRole(role: Role): boolean {
  return role === 'platform_owner';
}
