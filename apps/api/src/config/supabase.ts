import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env.js';

/**
 * Service-role client — bypasses RLS. Use ONLY in trusted server code paths
 * (auth bootstrap, background jobs). For tenant-scoped request handling,
 * prefer `tenantClient()` which sets the request-user context so RLS applies.
 */
export const supabaseAdmin: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

/**
 * Per-request client bound to the caller's access token, so Postgres RLS
 * policies evaluate against the authenticated user + tenant claim.
 */
export function tenantClient(accessToken: string): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

/**
 * Fresh anon-key client for user-session auth (signInWithPassword, etc).
 * MUST be used instead of `supabaseAdmin` for any session-establishing call:
 * signing in on the shared admin client would overwrite its PostgREST
 * Authorization header, silently downgrading later admin DB writes from
 * `service_role` (which bypasses RLS) to the signed-in user's role.
 */
export function anonClient(): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
