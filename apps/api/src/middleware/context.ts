import type { Request } from 'express';
import type { JwtClaims } from '@sprintops/shared';

/** Request-scoped auth + tenant context attached by `authenticate`. */
export interface RequestContext {
  userId: string;
  tenantId: string;
  role: JwtClaims['role'];
  email: string;
  accessToken: string;
}

/** Express Request augmented with our context. Set by middleware, read by handlers. */
export interface AuthedRequest extends Request {
  ctx?: RequestContext;
}

export function getContext(req: AuthedRequest): RequestContext {
  if (!req.ctx) {
    // Programmer error: a protected route was mounted without `authenticate`.
    throw new Error('Request context missing — did you forget the authenticate middleware?');
  }
  return req.ctx;
}
