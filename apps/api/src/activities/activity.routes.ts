import { Router } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { authenticate } from '../middleware/authenticate.js';
import { getContext } from '../middleware/context.js';
import { asyncHandler } from '../utils/async-handler.js';

export const activitiesRouter = Router();

activitiesRouter.use(authenticate);

/** Timeline for one entity (e.g. a feature) with actor names resolved. */
activitiesRouter.get(
  '/:entityType/:entityId',
  asyncHandler(async (req, res) => {
    const { tenantId } = getContext(req);
    const { data, error } = await supabaseAdmin
      .from('activities')
      .select('*, actor:users!activities_actor_id_fkey(full_name)')
      .eq('tenant_id', tenantId)
      .eq('entity_type', req.params.entityType!)
      .eq('entity_id', req.params.entityId!)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    res.json({
      data: (data ?? []).map((row) => {
        const actor = row.actor as { full_name?: string } | { full_name?: string }[] | null;
        const name = Array.isArray(actor) ? actor[0]?.full_name : actor?.full_name;
        const { actor: _a, ...rest } = row as Record<string, unknown>;
        return { ...rest, actor_name: name ?? null };
      }),
    });
  })
);
