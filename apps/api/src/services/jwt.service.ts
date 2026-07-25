import jwt, { type SignOptions } from 'jsonwebtoken';
import type { JwtClaims } from '@sprintops/shared';
import { env } from '../config/env.js';
import { unauthorized } from '../utils/errors.js';

type AccessPayload = Omit<JwtClaims, 'iat' | 'exp'>;

// @types/jsonwebtoken types expiresIn as `number | StringValue`; our env holds
// a validated duration string (e.g. "15m"), so narrow it to the expected type.
type Expiry = SignOptions['expiresIn'];

export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_TTL as Expiry,
  });
}

export function signRefreshToken(payload: { sub: string; tenant_id: string }): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_TTL as Expiry,
  });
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
