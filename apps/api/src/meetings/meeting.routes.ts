import { Router } from 'express';
import { createMeetingNoteSchema, updateMeetingNoteSchema } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { getContext } from '../middleware/context.js';
import { validate } from '../middleware/validate.js';
import { recordActivity } from '../services/activity.service.js';
import { emitToTenant } from '../realtime/socket.js';
import { asyncHandler } from '../utils/async-handler.js';
import { notFound } from '../utils/errors.js';

export const meetingsRouter = Router();
meetingsRouter.use(authenticate);

meetingsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { tenantId } = getContext(req);
    let q = supabaseAdmin.from('meeting_notes').select('*').eq('tenant_id', tenantId);
    const projectId = req.query.projectId as string | undefined;
    if (projectId) q = q.eq('project_id', projectId);
    const { data, error } = await q.order('meeting_date', { ascending: false });
    if (error) throw error;
    res.json({ data: data ?? [] });
  })
);

meetingsRouter.post(
  '/',
  authorize('projects', 'manage'),
  validate(createMeetingNoteSchema),
  asyncHandler(async (req, res) => {
    const { tenantId, userId } = getContext(req);
    const b = req.body as Record<string, unknown>;
    const { data, error } = await supabaseAdmin
      .from('meeting_notes')
      .insert({
        tenant_id: tenantId,
        project_id: b.projectId,
        sprint_id: b.sprintId ?? null,
        kind: b.kind,
        title: b.title,
        meeting_date: b.meetingDate ?? new Date().toISOString().slice(0, 10),
        attendees: b.attendees ?? [],
        agenda: b.agenda ?? null,
        notes: b.notes ?? null,
        action_items: b.actionItems ?? null,
        created_by: userId,
      })
      .select('*')
      .single();
    if (error) throw error;
    await recordActivity(tenantId, userId, {
      entityType: 'meeting',
      entityId: data.id,
      action: 'created',
      metadata: { title: data.title, kind: data.kind },
    });
    emitToTenant(tenantId, 'meeting:changed', { projectId: data.project_id });
    res.status(201).json(data);
  })
);

meetingsRouter.patch(
  '/:id',
  authorize('projects', 'manage'),
  validate(updateMeetingNoteSchema),
  asyncHandler(async (req, res) => {
    const { tenantId } = getContext(req);
    const b = req.body as Record<string, unknown>;
    const patch: Record<string, unknown> = {};
    if (b.kind !== undefined) patch.kind = b.kind;
    if (b.title !== undefined) patch.title = b.title;
    if (b.meetingDate !== undefined) patch.meeting_date = b.meetingDate;
    if (b.sprintId !== undefined) patch.sprint_id = b.sprintId;
    if (b.attendees !== undefined) patch.attendees = b.attendees;
    if (b.agenda !== undefined) patch.agenda = b.agenda;
    if (b.notes !== undefined) patch.notes = b.notes;
    if (b.actionItems !== undefined) patch.action_items = b.actionItems;

    const { data, error } = await supabaseAdmin
      .from('meeting_notes')
      .update(patch)
      .eq('tenant_id', tenantId)
      .eq('id', req.params.id!)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw notFound('Meeting note not found');
    emitToTenant(tenantId, 'meeting:changed', { projectId: data.project_id });
    res.json(data);
  })
);
