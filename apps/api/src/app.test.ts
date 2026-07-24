import request from 'supertest';
import { describe, it, expect, vi } from 'vitest';

// Env must exist before app modules import config/env.
vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-1234567890');
vi.stubEnv('JWT_REFRESH_SECRET', 'test-refresh-secret-1234567890');
vi.stubEnv('SUPABASE_URL', 'http://localhost:54321');
vi.stubEnv('SUPABASE_ANON_KEY', 'anon');
vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service');

const { createApp } = await import('./app.js');
const app = createApp();

describe('api smoke', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', service: 'sprintops-api' });
  });

  it('rejects invalid register payload with 400 + field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'nope' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('bad_request');
  });

  it('protects /api/auth/me without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
