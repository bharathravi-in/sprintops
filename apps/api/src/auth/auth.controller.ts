import type { Response } from 'express';
import type { InviteUserInput, LoginInput, RegisterInput } from '@sprintops/shared';
import { getContext, type AuthedRequest } from '../middleware/context.js';
import * as authService from './auth.service.js';

export async function register(req: AuthedRequest, res: Response): Promise<void> {
  const session = await authService.register(req.body as RegisterInput);
  res.status(201).json(session);
}

export async function login(req: AuthedRequest, res: Response): Promise<void> {
  const session = await authService.login(req.body as LoginInput);
  res.json(session);
}

export async function refresh(req: AuthedRequest, res: Response): Promise<void> {
  const tokens = await authService.refresh((req.body as { refreshToken: string }).refreshToken);
  res.json(tokens);
}

export async function me(req: AuthedRequest, res: Response): Promise<void> {
  const ctx = getContext(req);
  res.json({ userId: ctx.userId, tenantId: ctx.tenantId, role: ctx.role, email: ctx.email });
}

export async function inviteUser(req: AuthedRequest, res: Response): Promise<void> {
  const ctx = getContext(req);
  const invitation = await authService.inviteUser(ctx.tenantId, ctx.userId, req.body as InviteUserInput);
  res.status(201).json(invitation);
}
