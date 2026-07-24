import type { NextFunction, Response } from 'express';
import { verifyAccessToken } from '../services/jwt.service.js';
import { unauthorized } from '../utils/errors.js';
import type { AuthedRequest } from './context.js';

/**
 * Verifies the Bearer access token and attaches `req.ctx` (user + tenant + role).
 * The tenant_id lives in the token claims and is the anchor for all downstream
 * tenant scoping (API predicates + Postgres RLS).
 */
export function authenticate(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw unauthorized();
  }
  const token = header.slice('Bearer '.length);
  const claims = verifyAccessToken(token);

  req.ctx = {
    userId: claims.sub,
    tenantId: claims.tenant_id,
    role: claims.role,
    email: claims.email,
    accessToken: token,
  };
  next();
}
