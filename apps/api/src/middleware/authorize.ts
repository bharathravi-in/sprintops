import type { NextFunction, Response } from 'express';
import { can, type Access, type Module } from '@sprintops/shared';
import { forbidden } from '../utils/errors.js';
import { getContext, type AuthedRequest } from './context.js';

/**
 * Route guard: requires `required` access to `module` for the caller's role.
 * This is the coarse gate; row-level scoping (own/limited/team) is enforced
 * additionally in the service/repository layer and by Postgres RLS.
 */
export function authorize(module: Module, required: Access) {
  return (req: AuthedRequest, _res: Response, next: NextFunction): void => {
    const { role } = getContext(req);
    if (!can(role, module, required)) {
      throw forbidden(`Role "${role}" lacks "${required}" access to "${module}"`);
    }
    next();
  };
}
