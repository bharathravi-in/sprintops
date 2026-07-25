/**
 * Seeds a demo tenant with roles, a Client Admin, a Tech Lead, a Developer,
 * and one project — enough to exercise the Phase 0 → Phase 1 flow locally.
 *
 * Run with: pnpm seed   (uses SUPABASE_SERVICE_ROLE_KEY — bypasses RLS)
 */
import { PLAN_FEATURES } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';
import { logger } from '../utils/logger.js';

const DEMO_PASSWORD = 'SprintOps123!';

async function createUser(email: string, fullName: string, tenantId: string, role: string) {
  const { data: auth, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: DEMO_PASSWORD,
    email_confirm: true,
  });
  if (error || !auth.user) throw error ?? new Error(`Failed to create ${email}`);

  const { error: userErr } = await supabaseAdmin.from('users').insert({
    id: auth.user.id,
    tenant_id: tenantId,
    email,
    full_name: fullName,
    role,
    is_active: true,
    email_verified_at: new Date().toISOString(),
  });
  if (userErr) throw userErr;

  // RLS claims: tenant_id + role must live in app_metadata (see 0001_helpers.sql).
  await supabaseAdmin.auth.admin.updateUserById(auth.user.id, {
    app_metadata: { tenant_id: tenantId, role },
  });
  return auth.user.id;
}

async function main() {
  logger.info('Seeding demo tenant…');

  const { data: tenant, error } = await supabaseAdmin
    .from('tenants')
    .insert({ name: 'Acme Engineering', slug: 'acme', status: 'active', plan: 'professional' })
    .select('*')
    .single();
  if (error || !tenant) throw error ?? new Error('Failed to create tenant');

  await createUser('admin@acme.test', 'Ada Admin', tenant.id, 'client_admin');
  const leadId = await createUser('lead@acme.test', 'Leo Lead', tenant.id, 'tech_lead');
  await createUser('dev@acme.test', 'Dev Dana', tenant.id, 'developer');

  const { error: projectErr } = await supabaseAdmin.from('projects').insert([
    {
      tenant_id: tenant.id,
      name: 'Web Platform',
      key: 'WEB',
      description: 'Customer-facing web application',
      technology: ['React', 'Node.js'],
      status: 'active',
      priority: 'high',
      lead_id: leadId,
      created_by: leadId,
    },
    {
      tenant_id: tenant.id,
      name: 'Mobile App',
      key: 'MOB',
      description: 'iOS & Android app built with Flutter',
      technology: ['Flutter', 'Dart'],
      status: 'planning',
      priority: 'medium',
      lead_id: leadId,
      created_by: leadId,
    },
  ]);
  if (projectErr) logger.warn({ projectErr }, 'failed to seed projects');

  // Reusable checklist templates.
  const templates: { name: string; tech: string; items: string[] }[] = [
    {
      name: 'React Feature',
      tech: 'react',
      items: ['UI', 'API Integration', 'Responsive', 'Dark Mode', 'Unit Testing', 'Error Handling', 'Accessibility', 'Code Review', 'PR Raised', 'QA Passed', 'Production Ready'],
    },
    {
      name: 'Node Service',
      tech: 'node',
      items: ['API contract', 'Validation', 'Unit Testing', 'Integration Testing', 'Logging', 'Error Handling', 'Security review', 'Code Review', 'PR Raised', 'QA Passed'],
    },
  ];
  for (const tpl of templates) {
    const { data: t, error: tErr } = await supabaseAdmin
      .from('checklist_templates')
      .insert({ tenant_id: tenant.id, name: tpl.name, tech: tpl.tech, created_by: leadId })
      .select('id')
      .single();
    if (tErr || !t) {
      logger.warn({ tErr }, `failed to seed template ${tpl.name}`);
      continue;
    }
    await supabaseAdmin.from('checklist_template_items').insert(
      tpl.items.map((label, i) => ({ tenant_id: tenant.id, template_id: t.id, label, position: i }))
    );
  }

  logger.info(
    { tenant: tenant.slug, plan: tenant.plan, features: PLAN_FEATURES[tenant.plan as 'professional'] },
    'Seed complete. Login with admin@acme.test / lead@acme.test / dev@acme.test'
  );
  logger.info(`Demo password: ${DEMO_PASSWORD}`);
}

main().catch((err) => {
  logger.error({ err }, 'Seed failed');
  process.exit(1);
});
