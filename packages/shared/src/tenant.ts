import { z } from 'zod';
import { baseEntitySchema } from './common.js';

export const PLAN_TIERS = ['starter', 'professional', 'enterprise'] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const tenantStatus = z.enum(['active', 'suspended', 'trial']);
export type TenantStatus = z.infer<typeof tenantStatus>;

export const tenantSchema = baseEntitySchema.extend({
  name: z.string(),
  slug: z.string(),
  status: tenantStatus,
  plan: z.enum(PLAN_TIERS),
});
export type Tenant = z.infer<typeof tenantSchema>;

/**
 * Plan limits & feature gates. Checked centrally in API middleware and
 * reflected as feature flags in the web app.
 */
export interface PlanFeatures {
  maxUsers: number | null; // null = unlimited
  maxProjects: number | null;
  ai: boolean;
  gitIntegration: boolean;
  sprintAnalytics: boolean;
  sso: boolean;
  customDomain: boolean;
  apiAccess: boolean;
  advancedRbac: boolean;
  auditLogExport: boolean;
  whiteLabel: boolean;
}

export const PLAN_FEATURES: Record<PlanTier, PlanFeatures> = {
  starter: {
    maxUsers: 10,
    maxProjects: 2,
    ai: false,
    gitIntegration: false,
    sprintAnalytics: false,
    sso: false,
    customDomain: false,
    apiAccess: false,
    advancedRbac: false,
    auditLogExport: false,
    whiteLabel: false,
  },
  professional: {
    maxUsers: null,
    maxProjects: null,
    ai: true,
    gitIntegration: true,
    sprintAnalytics: true,
    sso: false,
    customDomain: false,
    apiAccess: false,
    advancedRbac: false,
    auditLogExport: false,
    whiteLabel: false,
  },
  enterprise: {
    maxUsers: null,
    maxProjects: null,
    ai: true,
    gitIntegration: true,
    sprintAnalytics: true,
    sso: true,
    customDomain: true,
    apiAccess: true,
    advancedRbac: true,
    auditLogExport: true,
    whiteLabel: true,
  },
};
