import { z } from 'zod';
import { uuid } from './common.js';

export const ATTACHMENT_KINDS = ['file', 'image', 'link'] as const;
export type AttachmentKind = (typeof ATTACHMENT_KINDS)[number];

export const attachmentSchema = z.object({
  id: uuid,
  tenant_id: uuid,
  feature_id: uuid.nullable(),
  uploaded_by: uuid.nullable(),
  file_name: z.string(),
  storage_path: z.string(),
  mime_type: z.string().nullable(),
  size_bytes: z.number().nullable(),
  kind: z.enum(ATTACHMENT_KINDS),
  url: z.string().nullable(),
  created_at: z.string(),
});
export type Attachment = z.infer<typeof attachmentSchema>;

/** Attachment plus a short-lived signed download URL. */
export type AttachmentWithUrl = Attachment & {
  uploader_name: string | null;
  download_url: string | null;
};

/** Attach an external link (Figma, Google Doc, …) rather than a file. */
export const addLinkSchema = z.object({
  fileName: z.string().min(1).max(200),
  url: z.string().url(),
});
export type AddLinkInput = z.infer<typeof addLinkSchema>;
