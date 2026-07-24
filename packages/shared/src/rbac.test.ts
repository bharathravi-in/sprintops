import { describe, it, expect } from 'vitest';
import { can, isPlatformRole } from './rbac.js';

describe('rbac permission matrix', () => {
  it('platform owner manages clients; nobody else can', () => {
    expect(can('platform_owner', 'clients', 'all')).toBe(true);
    expect(can('client_admin', 'clients', 'view')).toBe(false);
    expect(can('tech_lead', 'clients', 'view')).toBe(false);
  });

  it('developer gets own-scope on features but only view on projects', () => {
    expect(can('developer', 'features', 'own')).toBe(true);
    expect(can('developer', 'features', 'manage')).toBe(false);
    expect(can('developer', 'projects', 'view')).toBe(true);
    expect(can('developer', 'projects', 'manage')).toBe(false);
  });

  it('tech lead manages features and checklists', () => {
    expect(can('tech_lead', 'features', 'manage')).toBe(true);
    expect(can('tech_lead', 'checklist', 'manage')).toBe(true);
  });

  it('stakeholder is read-only everywhere it has access', () => {
    expect(can('stakeholder', 'projects', 'view')).toBe(true);
    expect(can('stakeholder', 'projects', 'manage')).toBe(false);
    expect(can('stakeholder', 'features', 'own')).toBe(false);
  });

  it('access levels are monotonic (manage implies view)', () => {
    expect(can('tech_lead', 'features', 'view')).toBe(true);
  });

  it('only platform_owner is a platform role', () => {
    expect(isPlatformRole('platform_owner')).toBe(true);
    expect(isPlatformRole('client_admin')).toBe(false);
  });
});
