import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { authenticate } from '../middleware/authenticate.js';
import { getContext } from '../middleware/context.js';
import { asyncHandler } from '../utils/async-handler.js';

export const usersRouter = Router();

usersRouter.use(authenticate);

/**
 * Member directory for the current tenant — basic profile fields used by
 * assignee pickers, @mentions and avatars. Available to any authenticated
 * tenant member (read-only, no sensitive fields).
 */
usersRouter.get(
  '/members',
  asyncHandler(async (req, res) => {
    const { tenantId } = getContext(req);
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, full_name, email, role, is_active')
      .eq('tenant_id', tenantId)
      .eq('is_active', true)
      .order('full_name');
    if (error) throw error;
    res.json({ data: data ?? [] });
  })
);
