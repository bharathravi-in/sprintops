import { FEATURE_STATUS_META, type FeatureStatus, type Priority } from '@sprintops/shared';
import type { Member } from '../services/users.js';

/** Board column order (excludes 'blocked', which is shown as a card badge). */
export const BOARD_COLUMNS: FeatureStatus[] = [
  'backlog',
  'todo',
  'in_progress',
  'in_review',
  'qa',
  'done',
];

export const statusLabel = (s: FeatureStatus) => FEATURE_STATUS_META[s].label;

/** Accent color per status column (theme palette keys resolved by the caller). */
export const STATUS_ACCENT: Record<FeatureStatus, string> = {
  backlog: '#64748b',
  todo: '#0ea5e9',
  in_progress: '#4f46e5',
  in_review: '#a855f7',
  qa: '#d97706',
  done: '#16a34a',
  blocked: '#dc2626',
};

export const PRIORITY_COLOR: Record<Priority, 'default' | 'info' | 'warning' | 'error'> = {
  low: 'default',
  medium: 'info',
  high: 'warning',
  critical: 'error',
};

export function initials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function memberName(members: Member[] | undefined, id: string | null): string | null {
  if (!id) return null;
  return members?.find((m) => m.id === id)?.full_name ?? null;
}
