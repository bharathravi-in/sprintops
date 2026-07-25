import { Router } from 'express';
import { can, createCommentSchema, updateCommentFlagsSchema } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';
import { authenticate } from '../middleware/authenticate.js';
import { getContext } from '../middleware/context.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/async-handler.js';
import * as service from './comment.service.js';

export const commentsRouter = Router();

commentsRouter.use(authenticate);

commentsRouter.get(
  '/feature/:featureId',
  asyncHandler(async (req, res) => {
    const { tenantId } = getContext(req);
    res.json({ data: await service.listComments(tenantId, req.params.featureId!) });
  })
);

commentsRouter.post(
  '/feature/:featureId',
  validate(createCommentSchema),
  asyncHandler(async (req, res) => {
    const { tenantId, userId } = getContext(req);
    // Resolve display name once for notification titles.
    const { data: me } = await supabaseAdmin
      .from('users')
      .select('full_name')
      .eq('id', userId)
      .single();
    const comment = await service.createComment(
      tenantId,
      userId,
      me?.full_name ?? 'Someone',
      req.params.featureId!,
      req.body
    );
    res.status(201).json(comment);
  })
);

commentsRouter.patch(
  '/:id',
  validate(updateCommentFlagsSchema),
  asyncHandler(async (req, res) => {
    const { tenantId, userId, role } = getContext(req);
    const isManager = can(role, 'features', 'manage');
    res.json(await service.updateFlags(tenantId, userId, isManager, req.params.id!, req.body));
  })
);
