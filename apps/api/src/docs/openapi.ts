import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  extendZodWithOpenApi,
} from '@asteasolutions/zod-to-openapi';
import {
  addChecklistItemSchema,
  applyTemplateSchema,
  createCommentSchema,
  createDailyUpdateSchema,
  createFeatureSchema,
  createProjectSchema,
  createSprintSchema,
  createStandupSchema,
  createTemplateSchema,
  inviteUserSchema,
  upsertStandupEntrySchema,
  loginSchema,
  moveFeatureSchema,
  refreshSchema,
  registerSchema,
  toggleChecklistItemSchema,
  updateFeatureSchema,
  updateProjectSchema,
  updateSprintSchema,
} from '@sprintops/shared';
import { z } from 'zod';

// Teach zod the `.openapi()` metadata helper (patches the shared zod instance).
extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();

// ── Reusable security scheme ──────────────────────────────────────────────
const bearerAuth = registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

// ── Response schemas (documentation-only shapes) ──────────────────────────
const tokensSchema = z
  .object({
    accessToken: z.string(),
    refreshToken: z.string(),
    expiresIn: z.number(),
  })
  .openapi('AuthTokens');

const userSchema = z
  .object({
    id: z.string().uuid(),
    tenant_id: z.string().uuid(),
    email: z.string().email(),
    full_name: z.string(),
    role: z.string(),
    is_active: z.boolean(),
  })
  .openapi('User');

const sessionSchema = z
  .object({ user: userSchema, tokens: tokensSchema })
  .openapi('SessionResponse');

const errorSchema = z
  .object({
    error: z.object({
      code: z.string(),
      message: z.string(),
      details: z.unknown().optional(),
    }),
  })
  .openapi('ApiError');

const healthSchema = z
  .object({ status: z.literal('ok'), service: z.string() })
  .openapi('Health');

// Register request bodies so they show as named schemas.
registry.register('RegisterInput', registerSchema.openapi('RegisterInput'));
registry.register('LoginInput', loginSchema.openapi('LoginInput'));
registry.register('RefreshInput', refreshSchema.openapi('RefreshInput'));
registry.register('InviteUserInput', inviteUserSchema.openapi('InviteUserInput'));
registry.register('CreateProjectInput', createProjectSchema.openapi('CreateProjectInput'));
registry.register('UpdateProjectInput', updateProjectSchema.openapi('UpdateProjectInput'));

const json = (schema: z.ZodTypeAny) => ({ content: { 'application/json': { schema } } });

// ── Paths ─────────────────────────────────────────────────────────────────
registry.registerPath({
  method: 'get',
  path: '/api/health',
  tags: ['System'],
  summary: 'Liveness probe',
  responses: { 200: { description: 'Service is up', ...json(healthSchema) } },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/register',
  tags: ['Auth'],
  summary: 'Register a new tenant and its first Client Admin',
  request: { body: json(registerSchema) },
  responses: {
    201: { description: 'Session created', ...json(sessionSchema) },
    400: { description: 'Validation error', ...json(errorSchema) },
    409: { description: 'Email already registered', ...json(errorSchema) },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/login',
  tags: ['Auth'],
  summary: 'Authenticate with email + password',
  request: { body: json(loginSchema) },
  responses: {
    200: { description: 'Session', ...json(sessionSchema) },
    401: { description: 'Invalid credentials', ...json(errorSchema) },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/refresh',
  tags: ['Auth'],
  summary: 'Exchange a refresh token for a new access token',
  request: { body: json(refreshSchema) },
  responses: {
    200: { description: 'New tokens', ...json(tokensSchema) },
    401: { description: 'Invalid refresh token', ...json(errorSchema) },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/auth/me',
  tags: ['Auth'],
  summary: 'Current session context (user + tenant + role)',
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: {
      description: 'Session context',
      ...json(
        z.object({
          userId: z.string().uuid(),
          tenantId: z.string().uuid(),
          role: z.string(),
          email: z.string().email(),
        })
      ),
    },
    401: { description: 'Not authenticated', ...json(errorSchema) },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/invitations',
  tags: ['Auth'],
  summary: 'Invite a user into the current tenant with a role',
  security: [{ [bearerAuth.name]: [] }],
  request: { body: json(inviteUserSchema) },
  responses: {
    201: {
      description: 'Invitation created',
      ...json(z.object({ id: z.string().uuid(), email: z.string().email(), role: z.string() })),
    },
    403: { description: 'Insufficient role', ...json(errorSchema) },
    409: { description: 'User already exists', ...json(errorSchema) },
  },
});

// ── Projects ──────────────────────────────────────────────────────────────
const projectSchema = z
  .object({
    id: z.string().uuid(),
    tenant_id: z.string().uuid(),
    name: z.string(),
    key: z.string(),
    description: z.string().nullable(),
    status: z.string(),
    priority: z.string(),
    technology: z.array(z.string()),
  })
  .openapi('Project');

const idParam = {
  params: z.object({ id: z.string().uuid() }),
};

registry.registerPath({
  method: 'get',
  path: '/api/projects',
  tags: ['Projects'],
  summary: 'List projects in the current tenant',
  security: [{ [bearerAuth.name]: [] }],
  responses: {
    200: { description: 'Projects', ...json(z.object({ data: z.array(projectSchema) })) },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/projects',
  tags: ['Projects'],
  summary: 'Create a project (requires manage access; enforces plan limits)',
  security: [{ [bearerAuth.name]: [] }],
  request: { body: json(createProjectSchema) },
  responses: {
    201: { description: 'Created', ...json(projectSchema) },
    402: { description: 'Plan limit reached', ...json(errorSchema) },
    409: { description: 'Duplicate project key', ...json(errorSchema) },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/projects/{id}',
  tags: ['Projects'],
  summary: 'Get a project by id',
  security: [{ [bearerAuth.name]: [] }],
  request: idParam,
  responses: {
    200: { description: 'Project', ...json(projectSchema) },
    404: { description: 'Not found', ...json(errorSchema) },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/projects/{id}',
  tags: ['Projects'],
  summary: 'Update a project',
  security: [{ [bearerAuth.name]: [] }],
  request: { ...idParam, body: json(updateProjectSchema) },
  responses: {
    200: { description: 'Updated', ...json(projectSchema) },
    404: { description: 'Not found', ...json(errorSchema) },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/projects/{id}',
  tags: ['Projects'],
  summary: 'Delete a project',
  security: [{ [bearerAuth.name]: [] }],
  request: idParam,
  responses: {
    204: { description: 'Deleted' },
    404: { description: 'Not found', ...json(errorSchema) },
  },
});

// ── Sprints ───────────────────────────────────────────────────────────────
registry.register('CreateSprintInput', createSprintSchema.openapi('CreateSprintInput'));
registry.register('UpdateSprintInput', updateSprintSchema.openapi('UpdateSprintInput'));

registry.registerPath({
  method: 'get',
  path: '/api/sprints',
  tags: ['Sprints'],
  summary: 'List sprints (optionally filtered by projectId)',
  security: [{ [bearerAuth.name]: [] }],
  request: { query: z.object({ projectId: z.string().uuid().optional() }) },
  responses: { 200: { description: 'Sprints', ...json(z.object({ data: z.array(z.any()) })) } },
});
registry.registerPath({
  method: 'post',
  path: '/api/sprints',
  tags: ['Sprints'],
  summary: 'Create a sprint',
  security: [{ [bearerAuth.name]: [] }],
  request: { body: json(createSprintSchema) },
  responses: { 201: { description: 'Created' }, 403: { description: 'Insufficient role', ...json(errorSchema) } },
});
registry.registerPath({
  method: 'patch',
  path: '/api/sprints/{id}',
  tags: ['Sprints'],
  summary: 'Update a sprint',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: json(updateSprintSchema) },
  responses: { 200: { description: 'Updated' }, 404: { description: 'Not found', ...json(errorSchema) } },
});

// ── Features ──────────────────────────────────────────────────────────────
registry.register('CreateFeatureInput', createFeatureSchema.openapi('CreateFeatureInput'));
registry.register('UpdateFeatureInput', updateFeatureSchema.openapi('UpdateFeatureInput'));
registry.register('MoveFeatureInput', moveFeatureSchema.openapi('MoveFeatureInput'));

registry.registerPath({
  method: 'get',
  path: '/api/features',
  tags: ['Features'],
  summary: 'List features (filter by projectId / sprintId / status / assigneeId)',
  security: [{ [bearerAuth.name]: [] }],
  request: {
    query: z.object({
      projectId: z.string().uuid().optional(),
      sprintId: z.string().uuid().optional(),
      status: z.string().optional(),
      assigneeId: z.string().uuid().optional(),
    }),
  },
  responses: { 200: { description: 'Features', ...json(z.object({ data: z.array(z.any()) })) } },
});
registry.registerPath({
  method: 'post',
  path: '/api/features',
  tags: ['Features'],
  summary: 'Create a feature (auto-generates its feature key)',
  security: [{ [bearerAuth.name]: [] }],
  request: { body: json(createFeatureSchema) },
  responses: { 201: { description: 'Created' }, 403: { description: 'Insufficient role', ...json(errorSchema) } },
});
registry.registerPath({
  method: 'patch',
  path: '/api/features/{id}',
  tags: ['Features'],
  summary: 'Update a feature (developers may edit only their assigned features)',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: json(updateFeatureSchema) },
  responses: {
    200: { description: 'Updated' },
    403: { description: 'Not your feature', ...json(errorSchema) },
    404: { description: 'Not found', ...json(errorSchema) },
  },
});
registry.registerPath({
  method: 'patch',
  path: '/api/features/{id}/move',
  tags: ['Features'],
  summary: 'Board drag-drop: set status + position',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: json(moveFeatureSchema) },
  responses: { 200: { description: 'Moved' } },
});

// ── Checklists ────────────────────────────────────────────────────────────
registry.register('CreateTemplateInput', createTemplateSchema.openapi('CreateTemplateInput'));

registry.registerPath({
  method: 'get',
  path: '/api/checklists/templates',
  tags: ['Checklists'],
  summary: 'List reusable checklist templates',
  security: [{ [bearerAuth.name]: [] }],
  responses: { 200: { description: 'Templates', ...json(z.object({ data: z.array(z.any()) })) } },
});
registry.registerPath({
  method: 'post',
  path: '/api/checklists/templates',
  tags: ['Checklists'],
  summary: 'Create a reusable checklist template',
  security: [{ [bearerAuth.name]: [] }],
  request: { body: json(createTemplateSchema) },
  responses: { 201: { description: 'Created' } },
});
registry.registerPath({
  method: 'get',
  path: '/api/checklists/feature/{featureId}',
  tags: ['Checklists'],
  summary: "List a feature's checklist items",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ featureId: z.string().uuid() }) },
  responses: { 200: { description: 'Items', ...json(z.object({ data: z.array(z.any()) })) } },
});
registry.registerPath({
  method: 'post',
  path: '/api/checklists/feature/{featureId}/apply-template',
  tags: ['Checklists'],
  summary: 'Copy a template onto a feature',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ featureId: z.string().uuid() }), body: json(applyTemplateSchema) },
  responses: { 201: { description: 'Applied' } },
});
registry.registerPath({
  method: 'post',
  path: '/api/checklists/feature/{featureId}',
  tags: ['Checklists'],
  summary: 'Add a checklist item to a feature',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ featureId: z.string().uuid() }), body: json(addChecklistItemSchema) },
  responses: { 201: { description: 'Added' } },
});
registry.registerPath({
  method: 'patch',
  path: '/api/checklists/item/{itemId}',
  tags: ['Checklists'],
  summary: 'Toggle a checklist item done/undone',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ itemId: z.string().uuid() }), body: json(toggleChecklistItemSchema) },
  responses: { 200: { description: 'Updated' } },
});

// ── Daily updates ─────────────────────────────────────────────────────────
registry.register('CreateDailyUpdateInput', createDailyUpdateSchema.openapi('CreateDailyUpdateInput'));

registry.registerPath({
  method: 'get',
  path: '/api/daily-updates',
  tags: ['Daily Tracker'],
  summary: 'List daily updates (developers scoped to their own)',
  security: [{ [bearerAuth.name]: [] }],
  request: { query: z.object({ featureId: z.string().uuid().optional(), userId: z.string().uuid().optional() }) },
  responses: { 200: { description: 'Updates', ...json(z.object({ data: z.array(z.any()) })) } },
});
registry.registerPath({
  method: 'post',
  path: '/api/daily-updates',
  tags: ['Daily Tracker'],
  summary: "Log the caller's daily update",
  security: [{ [bearerAuth.name]: [] }],
  request: { body: json(createDailyUpdateSchema) },
  responses: { 201: { description: 'Created' } },
});

// ── Dashboard ─────────────────────────────────────────────────────────────
registry.registerPath({
  method: 'get',
  path: '/api/dashboard/summary',
  tags: ['Dashboard'],
  summary: 'Live delivery KPIs + recent activity for the tenant',
  security: [{ [bearerAuth.name]: [] }],
  responses: { 200: { description: 'Summary', ...json(z.any()) } },
});

// ── Standups ──────────────────────────────────────────────────────────────
registry.register('CreateStandupInput', createStandupSchema.openapi('CreateStandupInput'));
registry.register('UpsertStandupEntryInput', upsertStandupEntrySchema.openapi('UpsertStandupEntryInput'));

registry.registerPath({
  method: 'get',
  path: '/api/standups',
  tags: ['Standups'],
  summary: 'List standups (optionally by projectId)',
  security: [{ [bearerAuth.name]: [] }],
  request: { query: z.object({ projectId: z.string().uuid().optional() }) },
  responses: { 200: { description: 'Standups', ...json(z.object({ data: z.array(z.any()) })) } },
});
registry.registerPath({
  method: 'post',
  path: '/api/standups',
  tags: ['Standups'],
  summary: "Start (or reuse) today's standup for a sprint",
  security: [{ [bearerAuth.name]: [] }],
  request: { body: json(createStandupSchema) },
  responses: { 201: { description: 'Standup' } },
});
registry.registerPath({
  method: 'get',
  path: '/api/standups/{id}',
  tags: ['Standups'],
  summary: 'Standup with all attendee entries',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: { 200: { description: 'Standup detail' } },
});
registry.registerPath({
  method: 'post',
  path: '/api/standups/{id}/entries',
  tags: ['Standups'],
  summary: "Submit/update the caller's Yesterday/Today/Blockers",
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ id: z.string().uuid() }), body: json(upsertStandupEntrySchema) },
  responses: { 200: { description: 'Updated standup detail' } },
});

// ── Collaboration (Phase 2) ───────────────────────────────────────────────
registry.register('CreateCommentInput', createCommentSchema.openapi('CreateCommentInput'));

registry.registerPath({
  method: 'get',
  path: '/api/comments/feature/{featureId}',
  tags: ['Collaboration'],
  summary: 'List comments on an issue (pinned first)',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ featureId: z.string().uuid() }) },
  responses: { 200: { description: 'Comments', ...json(z.object({ data: z.array(z.any()) })) } },
});
registry.registerPath({
  method: 'post',
  path: '/api/comments/feature/{featureId}',
  tags: ['Collaboration'],
  summary: 'Add a comment; @mentions and the assignee get notified',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ featureId: z.string().uuid() }), body: json(createCommentSchema) },
  responses: { 201: { description: 'Created' } },
});
registry.registerPath({
  method: 'get',
  path: '/api/notifications',
  tags: ['Collaboration'],
  summary: "The caller's notification inbox",
  security: [{ [bearerAuth.name]: [] }],
  responses: { 200: { description: 'Notifications', ...json(z.object({ data: z.array(z.any()) })) } },
});
registry.registerPath({
  method: 'get',
  path: '/api/notifications/unread-count',
  tags: ['Collaboration'],
  summary: 'Unread notification count',
  security: [{ [bearerAuth.name]: [] }],
  responses: { 200: { description: 'Count', ...json(z.object({ count: z.number() })) } },
});
registry.registerPath({
  method: 'get',
  path: '/api/activities/{entityType}/{entityId}',
  tags: ['Collaboration'],
  summary: 'Activity timeline for one entity',
  security: [{ [bearerAuth.name]: [] }],
  request: { params: z.object({ entityType: z.string(), entityId: z.string().uuid() }) },
  responses: { 200: { description: 'Activities', ...json(z.object({ data: z.array(z.any()) })) } },
});
registry.registerPath({
  method: 'get',
  path: '/api/search',
  tags: ['Collaboration'],
  summary: 'Global search across projects, issues, sprints, comments',
  security: [{ [bearerAuth.name]: [] }],
  request: { query: z.object({ q: z.string() }) },
  responses: { 200: { description: 'Results' } },
});

/** The generated OpenAPI 3.0 document, served as JSON and via Swagger UI. */
export function buildOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);
  return generator.generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'SprintOps API',
      version: '0.1.0',
      description:
        'Engineering Delivery Platform API. Schemas are generated from the shared Zod ' +
        'definitions in `@sprintops/shared`, so this spec stays in sync with runtime validation.',
    },
    servers: [{ url: 'http://localhost:4000', description: 'Local' }],
    tags: [
      { name: 'System', description: 'Health & diagnostics' },
      { name: 'Auth', description: 'Registration, login, sessions, invitations' },
      { name: 'Projects', description: 'Project CRUD (Phase 1)' },
      { name: 'Sprints', description: 'Sprint planning (Phase 1)' },
      { name: 'Standups', description: 'Daily standup meetings (Phase 1)' },
      { name: 'Features', description: 'Feature execution & board (Phase 1)' },
      { name: 'Checklists', description: 'Technical checklists & templates (Phase 1)' },
      { name: 'Daily Tracker', description: 'Developer daily updates (Phase 1)' },
      { name: 'Dashboard', description: 'Live delivery metrics (Phase 1)' },
      { name: 'Collaboration', description: 'Comments, notifications, activity, search (Phase 2)' },
    ],
  });
}
