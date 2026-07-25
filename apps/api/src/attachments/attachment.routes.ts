import { Router } from 'express';
import multer from 'multer';
import { addLinkSchema, type AttachmentWithUrl } from '@sprintops/shared';
import { supabaseAdmin } from '../config/supabase.js';
import { authenticate } from '../middleware/authenticate.js';
import { getContext } from '../middleware/context.js';
import { validate } from '../middleware/validate.js';
import { recordActivity } from '../services/activity.service.js';
import { emitToTenant } from '../realtime/socket.js';
import { asyncHandler } from '../utils/async-handler.js';
import { badRequest, notFound } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export const BUCKET = 'attachments';
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

export const attachmentsRouter = Router();
attachmentsRouter.use(authenticate);

/** Ensure the storage bucket exists (idempotent, private). */
async function ensureBucket(): Promise<void> {
  const { data } = await supabaseAdmin.storage.getBucket(BUCKET);
  if (!data) {
    const { error } = await supabaseAdmin.storage.createBucket(BUCKET, { public: false });
    if (error && !/already exists/i.test(error.message)) {
      logger.warn({ error }, 'Could not create attachments bucket');
    }
  }
}

async function withUrls(rows: Record<string, unknown>[]): Promise<AttachmentWithUrl[]> {
  return Promise.all(
    rows.map(async (r) => {
      const uploader = r.uploader as { full_name?: string } | { full_name?: string }[] | null;
      const name = Array.isArray(uploader) ? uploader[0]?.full_name : uploader?.full_name;
      let download: string | null = (r.url as string) ?? null;
      if (r.kind !== 'link' && r.storage_path) {
        const { data } = await supabaseAdmin.storage
          .from(BUCKET)
          .createSignedUrl(r.storage_path as string, 60 * 60);
        download = data?.signedUrl ?? null;
      }
      const { uploader: _u, ...rest } = r;
      return { ...(rest as AttachmentWithUrl), uploader_name: name ?? null, download_url: download };
    })
  );
}

attachmentsRouter.get(
  '/feature/:featureId',
  asyncHandler(async (req, res) => {
    const { tenantId } = getContext(req);
    const { data, error } = await supabaseAdmin
      .from('attachments')
      .select('*, uploader:users!attachments_uploaded_by_fkey(full_name)')
      .eq('tenant_id', tenantId)
      .eq('feature_id', req.params.featureId!)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json({ data: await withUrls((data ?? []) as Record<string, unknown>[]) });
  })
);

attachmentsRouter.post(
  '/feature/:featureId',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const { tenantId, userId } = getContext(req);
    const file = req.file;
    if (!file) throw badRequest('No file uploaded');
    await ensureBucket();

    const featureId = req.params.featureId!;
    const safeName = file.originalname.replace(/[^\w.\-]/g, '_');
    const path = `${tenantId}/${featureId}/${Date.now()}-${safeName}`;

    const { error: upErr } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(path, file.buffer, { contentType: file.mimetype, upsert: false });
    if (upErr) throw upErr;

    const { data, error } = await supabaseAdmin
      .from('attachments')
      .insert({
        tenant_id: tenantId,
        feature_id: featureId,
        uploaded_by: userId,
        file_name: file.originalname,
        storage_path: path,
        mime_type: file.mimetype,
        size_bytes: file.size,
        kind: file.mimetype.startsWith('image/') ? 'image' : 'file',
      })
      .select('*, uploader:users!attachments_uploaded_by_fkey(full_name)')
      .single();
    if (error) throw error;

    await recordActivity(tenantId, userId, {
      entityType: 'feature',
      entityId: featureId,
      action: 'attachment_added',
      metadata: { name: file.originalname },
    });
    emitToTenant(tenantId, 'attachment:changed', { featureId });

    const [withUrl] = await withUrls([data as Record<string, unknown>]);
    res.status(201).json(withUrl);
  })
);

attachmentsRouter.post(
  '/feature/:featureId/link',
  validate(addLinkSchema),
  asyncHandler(async (req, res) => {
    const { tenantId, userId } = getContext(req);
    const { fileName, url } = req.body as { fileName: string; url: string };
    const featureId = req.params.featureId!;

    const { data, error } = await supabaseAdmin
      .from('attachments')
      .insert({
        tenant_id: tenantId,
        feature_id: featureId,
        uploaded_by: userId,
        file_name: fileName,
        storage_path: '',
        kind: 'link',
        url,
      })
      .select('*, uploader:users!attachments_uploaded_by_fkey(full_name)')
      .single();
    if (error) throw error;
    emitToTenant(tenantId, 'attachment:changed', { featureId });
    const [withUrl] = await withUrls([data as Record<string, unknown>]);
    res.status(201).json(withUrl);
  })
);

attachmentsRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { tenantId } = getContext(req);
    const { data: existing } = await supabaseAdmin
      .from('attachments')
      .select('storage_path, kind, feature_id')
      .eq('tenant_id', tenantId)
      .eq('id', req.params.id!)
      .maybeSingle();
    if (!existing) throw notFound('Attachment not found');

    if (existing.kind !== 'link' && existing.storage_path) {
      await supabaseAdmin.storage.from(BUCKET).remove([existing.storage_path]);
    }
    const { error } = await supabaseAdmin
      .from('attachments')
      .delete()
      .eq('tenant_id', tenantId)
      .eq('id', req.params.id!);
    if (error) throw error;
    emitToTenant(tenantId, 'attachment:changed', { featureId: existing.feature_id });
    res.status(204).end();
  })
);
