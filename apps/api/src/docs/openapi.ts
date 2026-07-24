import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  extendZodWithOpenApi,
} from '@asteasolutions/zod-to-openapi';
import {
  inviteUserSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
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
    ],
  });
}
