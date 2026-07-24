import jwt from 'jsonwebtoken';
import type { JwtClaims } from '@sprintops/shared';
import { env } from '../config/env.js';
import { unauthorized } from '../utils/errors.js';

type AccessPayload = Omit<JwtClaims, 'iat' | 'exp'>;

export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_TTL });
}

export function signRefreshToken(payload: { sub: string; tenant_id: string }): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_TTL });
}

export function verifyAccessToken(token: string): JwtClaims {
  try {
    return jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtClaims;
  } catch {
    throw unauthorized('Invalid or expired access token');
  }
}

export function verifyRefreshToken(token: string): { sub: string; tenant_id: string } {
  try {
    return jwt.verify(token, env.JWT_REFRESH_SECRET) as { sub: string; tenant_id: string };
  } catch {
    throw unauthorized('Invalid or expired refresh token');
  }
}
