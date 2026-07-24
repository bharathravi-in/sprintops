import { z } from 'zod';

/** UUID primary key used across all tables. */
export const uuid = z.string().uuid();

/** ISO timestamp string. */
export const isoDate = z.string().datetime({ offset: true });

/** Fields present on every tenant-scoped row. */
export const baseEntitySchema = z.object({
  id: uuid,
  tenant_id: uuid,
  created_at: isoDate,
  updated_at: isoDate,
});
export type BaseEntity = z.infer<typeof baseEntitySchema>;

/** Standard paginated list request. */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  sortBy: z.string().optional(),
  sortDir: z.enum(['asc', 'desc']).default('desc'),
});
export type Pagination = z.infer<typeof paginationSchema>;

/** Standard API envelope for lists. */
export interface Paginated<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
}

/** Standard API error shape returned by the Express error handler. */
export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
