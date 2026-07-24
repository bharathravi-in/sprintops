import type {
  AuthTokens,
  InviteUserInput,
  LoginInput,
  RegisterInput,
  SessionResponse,
  User,
} from '@sprintops/shared';
import { anonClient, supabaseAdmin } from '../config/supabase.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../services/jwt.service.js';
import { conflict, unauthorized } from '../utils/errors.js';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function toTokens(user: Pick<User, 'id' | 'tenant_id' | 'role' | 'email'>): AuthTokens {
  const accessToken = signAccessToken({
    sub: user.id,
    tenant_id: user.tenant_id,
    role: user.role,
    email: user.email,
  });
  const refreshToken = signRefreshToken({ sub: user.id, tenant_id: user.tenant_id });
  return { accessToken, refreshToken, expiresIn: 15 * 60 };
}

async function loadUser(userId: string): Promise<User> {
  const { data, error } = await supabaseAdmin
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();
  if (error || !data) throw unauthorized('User not found');
  return data as User;
}

/**
 * Register a new tenant + its first Client Admin.
 * Identity/credentials live in Supabase Auth; our app JWT carries tenant + role.
 */
export async function register(input: RegisterInput): Promise<SessionResponse> {
  const { data: authUser, error: authErr } = await supabaseAdmin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    // Auto-confirm so the new admin can sign in immediately.
    // TODO(P0): replace with a real email-verification flow.
    email_confirm: true,
  });
  if (authErr || !authUser.user) {
    if (authErr?.message?.match(/already/i)) throw conflict('Email already registered');
    throw authErr ?? new Error('Failed to create auth user');
  }

  const { data: tenant, error: tenantErr } = await supabaseAdmin
    .from('tenants')
    .insert({ name: input.companyName, slug: slugify(input.companyName), status: 'trial', plan: 'starter' })
    .select('*')
    .single();
  if (tenantErr || !tenant) throw tenantErr ?? new Error('Failed to create tenant');

  const { data: user, error: userErr } = await supabaseAdmin
    .from('users')
    .insert({
      id: authUser.user.id,
      tenant_id: tenant.id,
      email: input.email,
      full_name: input.fullName,
      role: 'client_admin',
      is_active: true,
    })
    .select('*')
    .single();
  if (userErr || !user) throw userErr ?? new Error('Failed to create user');

  // Embed tenant + role in Supabase app_metadata so they ride in the JWT
  // claims and Postgres RLS policies (current_tenant_id()) can enforce isolation.
  await supabaseAdmin.auth.admin.updateUserById(authUser.user.id, {
    app_metadata: { tenant_id: tenant.id, role: 'client_admin' },
  });

  return { user: user as User, tokens: toTokens(user as User) };
}

export async function login(input: LoginInput): Promise<SessionResponse> {
  // Use a dedicated anon client — never sign in on supabaseAdmin (see anonClient docs).
  const { data, error } = await anonClient().auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });
  if (error || !data.user) throw unauthorized('Invalid email or password');

  const user = await loadUser(data.user.id);
  if (!user.is_active) throw unauthorized('Account is deactivated');
  return { user, tokens: toTokens(user) };
}

export async function refresh(refreshToken: string): Promise<AuthTokens> {
  const { sub } = verifyRefreshToken(refreshToken);
  const user = await loadUser(sub);
  return toTokens(user);
}

/**
 * Invite a user into the CURRENT tenant with a role. Creates a pending
 * invitation row; acceptance (separate flow) provisions the auth user.
 */
export async function inviteUser(
  tenantId: string,
  invitedBy: string,
  input: InviteUserInput
): Promise<{ id: string; email: string; role: string }> {
  const { data: existing } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('tenant_id', tenantId)
    .eq('email', input.email)
    .maybeSingle();
  if (existing) throw conflict('A user with that email already exists in this tenant');

  const { data, error } = await supabaseAdmin
    .from('invitations')
    .insert({
      tenant_id: tenantId,
      email: input.email,
      role: input.role,
      full_name: input.fullName ?? null,
      reporting_manager_id: input.reportingManagerId ?? null,
      department_id: input.departmentId ?? null,
      invited_by: invitedBy,
      status: 'pending',
    })
    .select('id, email, role')
    .single();
  if (error || !data) throw error ?? new Error('Failed to create invitation');

  // TODO(P2): enqueue invitation email via BullMQ notification queue.
  return data as { id: string; email: string; role: string };
}
