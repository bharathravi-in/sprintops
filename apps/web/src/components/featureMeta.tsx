import AccountTreeRoundedIcon from '@mui/icons-material/AccountTreeRounded';
import BugReportRoundedIcon from '@mui/icons-material/BugReportRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import BookmarkRoundedIcon from '@mui/icons-material/BookmarkRounded';
import KeyboardArrowUpRoundedIcon from '@mui/icons-material/KeyboardArrowUpRounded';
import KeyboardDoubleArrowUpRoundedIcon from '@mui/icons-material/KeyboardDoubleArrowUpRounded';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import DragHandleRoundedIcon from '@mui/icons-material/DragHandleRounded';
import { Box, Tooltip } from '@mui/material';
import {
  FEATURE_STATUS_META,
  FEATURE_TYPE_META,
  type FeatureStatus,
  type FeatureType,
  type Priority,
} from '@sprintops/shared';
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

/** Accent color per status (used for column header dots). */
export const STATUS_ACCENT: Record<FeatureStatus, string> = {
  backlog: '#6b778c',
  todo: '#42526e',
  in_progress: '#0052cc',
  in_review: '#6554c0',
  qa: '#ff8b00',
  done: '#36b37e',
  blocked: '#de350b',
};

// ── Issue type icon (Jira-style square glyph) ───────────────────────────────
const TYPE_ICON: Record<FeatureType, typeof TaskAltRoundedIcon> = {
  epic: BoltRoundedIcon,
  story: BookmarkRoundedIcon,
  task: TaskAltRoundedIcon,
  bug: BugReportRoundedIcon,
  subtask: AccountTreeRoundedIcon,
};

export function TypeIcon({ type, size = 16 }: { type: FeatureType; size?: number }) {
  const Icon = TYPE_ICON[type];
  const meta = FEATURE_TYPE_META[type];
  return (
    <Tooltip title={meta.label}>
      <Box
        sx={{
          width: size + 4,
          height: size + 4,
          borderRadius: '3px',
          display: 'grid',
          placeItems: 'center',
          bgcolor: meta.color,
          color: '#fff',
          flexShrink: 0,
        }}
      >
        <Icon sx={{ fontSize: size - 2 }} />
      </Box>
    </Tooltip>
  );
}

// ── Priority indicator (Jira-style arrow, not a pill) ───────────────────────
const PRIORITY_META: Record<Priority, { color: string; icon: typeof KeyboardArrowUpRoundedIcon }> = {
  low: { color: '#6b778c', icon: KeyboardArrowDownRoundedIcon },
  medium: { color: '#ff8b00', icon: DragHandleRoundedIcon },
  high: { color: '#ff7452', icon: KeyboardArrowUpRoundedIcon },
  critical: { color: '#de350b', icon: KeyboardDoubleArrowUpRoundedIcon },
};

export function PriorityIcon({ priority, size = 18 }: { priority: Priority; size?: number }) {
  const meta = PRIORITY_META[priority];
  const Icon = meta.icon;
  return (
    <Tooltip title={`${priority.charAt(0).toUpperCase()}${priority.slice(1)} priority`}>
      <Icon sx={{ fontSize: size, color: meta.color }} />
    </Tooltip>
  );
}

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
