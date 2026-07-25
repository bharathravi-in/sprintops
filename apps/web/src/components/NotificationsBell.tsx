import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import {
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  Popover,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useState } from 'react';
import { useNotifications, useReadAll, useUnreadCount } from '../hooks/useCollab.js';
import { initials } from './featureMeta.js';

function timeAgo(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const KIND_EMOJI: Record<string, string> = {
  mention: '💬',
  comment: '💬',
  assignment: '👤',
  blocker: '🚩',
  status_change: '🔄',
};

export function NotificationsBell() {
  const theme = useTheme();
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const open = !!anchor;
  const { data: unread } = useUnreadCount();
  const { data: items } = useNotifications(open);
  const readAll = useReadAll();

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton onClick={(e) => setAnchor(e.currentTarget)}>
          <Badge color="error" badgeContent={unread ?? 0} max={99}>
            <NotificationsNoneRoundedIcon />
          </Badge>
        </IconButton>
      </Tooltip>
      <Popover
        open={open}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{ sx: { width: 380, maxHeight: 480 } }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle2">Notifications</Typography>
          <Button
            size="small"
            startIcon={<DoneAllRoundedIcon />}
            onClick={() => readAll.mutate()}
            disabled={!unread}
          >
            Mark all read
          </Button>
        </Stack>
        <Divider />
        <Box sx={{ overflowY: 'auto' }}>
          {(items ?? []).map((n) => (
            <Stack
              key={n.id}
              direction="row"
              spacing={1.5}
              sx={{
                px: 2,
                py: 1.25,
                bgcolor: n.read_at ? 'transparent' : alpha(theme.palette.primary.main, 0.06),
                borderBottom: `1px solid ${theme.palette.divider}`,
              }}
            >
              <Avatar sx={{ width: 30, height: 30, fontSize: '0.7rem', bgcolor: 'primary.main' }}>
                {n.actor_name ? initials(n.actor_name) : KIND_EMOJI[n.kind] ?? '•'}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ lineHeight: 1.35 }}>
                  {KIND_EMOJI[n.kind] ?? ''} {n.title}
                </Typography>
                {n.body && (
                  <Typography variant="caption" color="text.secondary" noWrap display="block">
                    {n.body}
                  </Typography>
                )}
                <Typography variant="caption" color="text.secondary">
                  {timeAgo(n.created_at)}
                </Typography>
              </Box>
            </Stack>
          ))}
          {(items ?? []).length === 0 && (
            <Typography variant="body2" color="text.secondary" textAlign="center" py={4}>
              You're all caught up 🎉
            </Typography>
          )}
        </Box>
      </Popover>
    </>
  );
}
