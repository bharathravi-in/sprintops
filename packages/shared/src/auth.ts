import { z } from 'zod';
import { ROLES } from './rbac.js';
import { baseEntitySchema, uuid } from './common.js';

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128)
  .regex(/[a-z]/, 'Must contain a lowercase letter')
  .regex(/[A-Z]/, 'Must contain an uppercase letter')
  .regex(/[0-9]/, 'Must contain a number');

/** New tenant + first admin user. */
export const registerSchema = z.object({
  companyName: z.string().min(2).max(120),
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: passwordSchema,
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const inviteUserSchema = z.object({
  email: z.string().email(),
  role: z.enum(ROLES),
  fullName: z.string().min(2).max(120).optional(),
  reportingManagerId: uuid.optional(),
  departmentId: uuid.optional(),
});
export type InviteUserInput = z.infer<typeof inviteUserSchema>;

export const acceptInviteSchema = z.object({
  token: z.string().min(1),
  fullName: z.string().min(2).max(120),
  password: passwordSchema,
});

/** Claims embedded in the signed access token. */
export interface JwtClaims {
  sub: string; // user id
  tenant_id: string;
  role: (typeof ROLES)[number];
  email: string;
  iat?: number;
  exp?: number;
}

export const userSchema = baseEntitySchema.extend({
  email: z.string().email(),
  full_name: z.string(),
  role: z.enum(ROLES),
  reporting_manager_id: uuid.nullable(),
  department_id: uuid.nullable(),
  is_active: z.boolean(),
  email_verified_at: z.string().datetime({ offset: true }).nullable(),
});
export type User = z.infer<typeof userSchema>;

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface SessionResponse {
  user: Omit<User, 'tenant_id'> & { tenant_id: string };
  tokens: AuthTokens;
}
