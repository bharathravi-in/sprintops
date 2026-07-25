import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import { Avatar, Box, Chip, Stack, Tooltip, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import type { Feature, FeatureStatus } from '@sprintops/shared';
import { useState } from 'react';
import type { Member } from '../services/users.js';
import {
  BOARD_COLUMNS,
  PRIORITY_COLOR,
  STATUS_ACCENT,
  initials,
  memberName,
  statusLabel,
} from './featureMeta.js';

interface Props {
  features: Feature[];
  members?: Member[];
  onMove: (id: string, status: FeatureStatus) => void;
  onOpen?: (feature: Feature) => void;
}

function FeatureCard({
  feature,
  members,
  onOpen,
  onDragStart,
}: {
  feature: Feature;
  members?: Member[];
  onOpen?: (f: Feature) => void;
  onDragStart: (e: React.DragEvent) => void;
}) {
  const theme = useTheme();
  const assignee = memberName(members, feature.assignee_id);
  return (
    <Box
      draggable
      onDragStart={onDragStart}
      onClick={() => onOpen?.(feature)}
      sx={{
        p: 1.5,
        borderRadius: 2.5,
        border: `1px solid ${theme.palette.divider}`,
        bgcolor: 'background.paper',
        cursor: 'grab',
        transition: 'box-shadow .15s, border-color .15s',
        '&:hover': { boxShadow: theme.shadows[2], borderColor: alpha(theme.palette.primary.main, 0.5) },
        '&:active': { cursor: 'grabbing' },
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.75}>
        <Typography variant="caption" fontWeight={700} color="text.secondary">
          {feature.feature_key}
        </Typography>
        {feature.status === 'blocked' && (
          <Tooltip title="Blocked">
            <BlockRoundedIcon sx={{ fontSize: 16, color: 'error.main' }} />
          </Tooltip>
        )}
      </Stack>
      <Typography variant="body2" fontWeight={600} mb={1}>
        {feature.title}
      </Typography>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Stack direction="row" spacing={0.5}>
          <Chip
            label={feature.priority}
            size="small"
            color={PRIORITY_COLOR[feature.priority]}
            sx={{ height: 20, fontSize: '0.65rem', textTransform: 'capitalize' }}
          />
          {feature.story_points != null && (
            <Chip label={`${feature.story_points} pts`} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }} />
          )}
        </Stack>
        {assignee && (
          <Tooltip title={assignee}>
            <Avatar sx={{ width: 24, height: 24, fontSize: '0.65rem', bgcolor: 'primary.main' }}>
              {initials(assignee)}
            </Avatar>
          </Tooltip>
        )}
      </Stack>
    </Box>
  );
}

export function FeatureBoard({ features, members, onMove, onOpen }: Props) {
  const theme = useTheme();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<FeatureStatus | null>(null);

  const byStatus = (status: FeatureStatus) =>
    features
      .filter((f) => f.status === status)
      .sort((a, b) => a.position - b.position);

  return (
    <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 1 }}>
      {BOARD_COLUMNS.map((col) => {
        const items = byStatus(col);
        const accent = STATUS_ACCENT[col];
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
              width: 288,
              flexShrink: 0,
              borderRadius: 3,
              p: 1.25,
              bgcolor: isOver ? alpha(accent, 0.08) : alpha(theme.palette.text.primary, 0.02),
              border: `1px solid ${isOver ? alpha(accent, 0.5) : theme.palette.divider}`,
              transition: 'background-color .15s, border-color .15s',
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} px={0.5} mb={1.25}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: accent }} />
              <Typography variant="subtitle2">{statusLabel(col)}</Typography>
              <Chip label={items.length} size="small" sx={{ height: 20, minWidth: 24 }} />
            </Stack>
            <Stack spacing={1.25} sx={{ minHeight: 40 }}>
              {items.map((f) => (
                <FeatureCard
                  key={f.id}
                  feature={f}
                  members={members}
                  onOpen={onOpen}
                  onDragStart={() => setDragId(f.id)}
                />
              ))}
              {items.length === 0 && (
                <Typography variant="caption" color="text.disabled" sx={{ px: 1, py: 2 }}>
                  Drop features here
                </Typography>
              )}
            </Stack>
          </Box>
        );
      })}
    </Box>
  );
}
