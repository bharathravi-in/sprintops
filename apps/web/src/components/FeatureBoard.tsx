import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import { Avatar, Box, Stack, Tooltip, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { FEATURE_TYPE_META, type Feature, type FeatureStatus } from '@sprintops/shared';
import { useState } from 'react';
import type { Member } from '../services/users.js';
import {
  BOARD_COLUMNS,
  PriorityIcon,
  STATUS_ACCENT,
  TypeIcon,
  initials,
  memberName,
  statusLabel,
} from './featureMeta.js';

interface Props {
  features: Feature[];
  /** All issues in the project (for resolving parent/epic labels). */
  issues?: Feature[];
  members?: Member[];
  onMove: (id: string, status: FeatureStatus) => void;
  onOpen?: (feature: Feature) => void;
}

function FeatureCard({
  feature,
  parent,
  members,
  onOpen,
  onDragStart,
}: {
  feature: Feature;
  parent?: Feature;
  members?: Member[];
  onOpen?: (f: Feature) => void;
  onDragStart: (e: React.DragEvent) => void;
}) {
  const theme = useTheme();
  const assignee = memberName(members, feature.assignee_id);
  const parentColor = parent ? FEATURE_TYPE_META[parent.type].color : undefined;
  return (
    <Box
      draggable
      onDragStart={onDragStart}
      onClick={() => onOpen?.(feature)}
      sx={{
        p: 1.25,
        borderRadius: '3px',
        border: `1px solid ${theme.palette.divider}`,
        borderLeft: feature.status === 'blocked' ? '3px solid' : `1px solid ${theme.palette.divider}`,
        borderLeftColor: feature.status === 'blocked' ? 'error.main' : undefined,
        bgcolor: 'background.paper',
        cursor: 'pointer',
        boxShadow: '0 1px 1px rgba(9,30,66,0.08)',
        transition: 'background-color .12s, box-shadow .12s',
        '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.04) },
      }}
    >
      {parent && parentColor && (
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            maxWidth: '100%',
            mb: 0.75,
            px: 0.75,
            py: 0.15,
            borderRadius: '3px',
            bgcolor: alpha(parentColor, 0.15),
            color: parentColor,
            fontSize: '0.65rem',
            fontWeight: 700,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
          }}
        >
          <Typography variant="inherit" noWrap>
            {parent.feature_key} · {parent.title}
          </Typography>
        </Box>
      )}
      <Typography variant="body2" sx={{ mb: 1, lineHeight: 1.35 }}>
        {feature.title}
      </Typography>
      <Stack direction="row" alignItems="center" spacing={0.75}>
        <TypeIcon type={feature.type} />
        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ letterSpacing: '0.02em' }}>
          {feature.feature_key}
        </Typography>
        {feature.status === 'blocked' && (
          <Tooltip title="Blocked">
            <BlockRoundedIcon sx={{ fontSize: 15, color: 'error.main' }} />
          </Tooltip>
        )}
        <Box flexGrow={1} />
        <PriorityIcon priority={feature.priority} />
        {feature.story_points != null && (
          <Box
            sx={{
              minWidth: 18,
              height: 18,
              px: 0.5,
              borderRadius: '9px',
              display: 'grid',
              placeItems: 'center',
              bgcolor: alpha(theme.palette.text.primary, 0.08),
              fontSize: '0.68rem',
              fontWeight: 700,
              color: 'text.secondary',
            }}
          >
            {feature.story_points}
          </Box>
        )}
        {assignee && (
          <Tooltip title={assignee}>
            <Avatar sx={{ width: 22, height: 22, fontSize: '0.6rem', bgcolor: 'primary.main' }}>
              {initials(assignee)}
            </Avatar>
          </Tooltip>
        )}
      </Stack>
    </Box>
  );
}

export function FeatureBoard({ features, issues, members, onMove, onOpen }: Props) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<FeatureStatus | null>(null);

  const byId = new Map((issues ?? features).map((f) => [f.id, f]));
  const byStatus = (status: FeatureStatus) =>
    features.filter((f) => f.status === status).sort((a, b) => a.position - b.position);

  return (
    <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', pb: 1 }}>
      {BOARD_COLUMNS.map((col) => {
        const items = byStatus(col);
        const isOver = overCol === col;
        return (
          <Box
            key={col}
            onDragOver={(e) => {
              e.preventDefault();
              setOverCol(col);
            }}
            onDragLeave={() => setOverCol((c) => (c === col ? null : c))}
            onDrop={() => {
              if (dragId) onMove(dragId, col);
              setDragId(null);
              setOverCol(null);
            }}
            sx={{
              width: 280,
              flexShrink: 0,
              borderRadius: '6px',
              bgcolor: isOver
                ? alpha(theme.palette.primary.main, 0.1)
                : isDark
                  ? alpha('#fff', 0.04)
                  : '#f4f5f7',
              transition: 'background-color .12s',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: 'calc(100vh - 260px)',
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 1.5, pt: 1.5, pb: 1 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: STATUS_ACCENT[col] }} />
              <Typography
                variant="caption"
                sx={{ fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'text.secondary' }}
              >
                {statusLabel(col)}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {items.length}
              </Typography>
            </Stack>
            <Stack spacing={1} sx={{ px: 1, pb: 1, overflowY: 'auto', flexGrow: 1, minHeight: 24 }}>
              {items.map((f) => (
                <FeatureCard
                  key={f.id}
                  feature={f}
                  parent={f.parent_id ? byId.get(f.parent_id) : undefined}
                  members={members}
                  onOpen={onOpen}
                  onDragStart={() => setDragId(f.id)}
                />
              ))}
              {items.length === 0 && (
                <Box
                  sx={{
                    border: `1px dashed ${theme.palette.divider}`,
                    borderRadius: '3px',
                    py: 2,
                    textAlign: 'center',
                  }}
                >
                  <Typography variant="caption" color="text.disabled">
                    Drop here
                  </Typography>
                </Box>
              )}
            </Stack>
          </Box>
        );
      })}
    </Box>
  );
}
