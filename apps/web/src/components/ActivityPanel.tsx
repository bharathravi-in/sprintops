import { Box, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useEntityActivity } from '../hooks/useCollab.js';

const ACTION_LABEL: Record<string, string> = {
  created: 'created this issue',
  updated: 'updated fields',
  deleted: 'deleted',
  assigned: 'changed the assignee',
  status_changed: 'moved status',
  comment_added: 'commented',
  checklist_updated: 'updated the checklist',
  checklist_item_added: 'added a checklist item',
  checklist_template_applied: 'applied a checklist template',
  daily_update_added: 'logged a daily update',
};

function describe(action: string, meta: Record<string, unknown>): string {
  const base = ACTION_LABEL[action] ?? action.replace(/_/g, ' ');
  if (action === 'status_changed' && meta.from && meta.to) {
    return `moved status: ${String(meta.from)} → ${String(meta.to)}`;
  }
  if (action === 'checklist_updated' && meta.label !== undefined) {
    return `${meta.isDone ? 'checked' : 'unchecked'} "${String(meta.label)}"`;
  }
  return base;
}

function timeAgo(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

/** Chronological audit trail for one entity (feature/standup/…). */
export function ActivityPanel({ entityType, entityId }: { entityType: string; entityId: string }) {
  const theme = useTheme();
  const { data: items } = useEntityActivity(entityType, entityId);

  return (
    <Stack spacing={0}>
      {(items ?? []).map((a, i) => (
        <Stack key={a.id} direction="row" spacing={1.5}>
          {/* Rail */}
          <Stack alignItems="center" sx={{ width: 12 }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'primary.main', mt: 0.75 }} />
            {i < (items?.length ?? 0) - 1 && (
              <Box sx={{ width: 2, flexGrow: 1, bgcolor: theme.palette.divider }} />
            )}
          </Stack>
          <Box sx={{ pb: 2 }}>
            <Typography variant="body2">
              <strong>{a.actor_name ?? 'System'}</strong>{' '}
              {describe(a.action, a.metadata ?? {})}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {timeAgo(a.created_at)}
            </Typography>
          </Box>
        </Stack>
      ))}
      {(items ?? []).length === 0 && (
        <Typography variant="body2" color="text.secondary" textAlign="center" py={2}>
          No activity recorded yet.
        </Typography>
      )}
    </Stack>
  );
}
