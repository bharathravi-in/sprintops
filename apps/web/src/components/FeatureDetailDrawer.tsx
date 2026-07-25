import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import {
  Box,
  Divider,
  Drawer,
  IconButton,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import {
  FEATURE_STATUSES,
  PRIORITIES,
  can,
  type Feature,
} from '@sprintops/shared';
import { useState } from 'react';
import { useUpdateFeature } from '../hooks/useFeatures.js';
import type { Member } from '../services/users.js';
import { useAuth } from '../store/AuthContext.js';
import { ChecklistPanel } from './ChecklistPanel.js';
import { DailyUpdatesPanel } from './DailyUpdatesPanel.js';
import { statusLabel } from './featureMeta.js';

export function FeatureDetailDrawer({
  projectId,
  feature,
  members,
  onClose,
}: {
  projectId: string;
  feature: Feature | null;
  members?: Member[];
  onClose: () => void;
}) {
  const { user } = useAuth();
  const update = useUpdateFeature(projectId);
  const [tab, setTab] = useState(0);

  const canManage = user ? can(user.role, 'features', 'manage') : false;
  const isAssignee = !!user && feature?.assignee_id === user.userId;
  const canEdit = canManage || isAssignee;
  const canLog = user ? can(user.role, 'daily_tracker', 'own') : false;

  const patch = (p: Parameters<typeof update.mutate>[0]['patch']) => {
    if (feature) update.mutate({ id: feature.id, patch: p });
  };

  return (
    <Drawer
      anchor="right"
      open={!!feature}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 480 }, maxWidth: '100%' } }}
    >
      {feature && (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ p: 2, pb: 1 }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              {feature.feature_key}
            </Typography>
            <IconButton size="small" onClick={onClose}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>

          <Box sx={{ px: 2 }}>
            <Typography variant="h6" mb={2}>
              {feature.title}
            </Typography>

            {/* Quick-edit row */}
            <Stack direction="row" spacing={1.5} mb={2} flexWrap="wrap" useFlexGap>
              <TextField
                select
                size="small"
                label="Status"
                value={feature.status}
                disabled={!canEdit || update.isPending}
                onChange={(e) => patch({ status: e.target.value as Feature['status'] })}
                sx={{ minWidth: 140 }}
              >
                {FEATURE_STATUSES.map((s) => (
                  <MenuItem key={s} value={s}>
                    {statusLabel(s)}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label="Priority"
                value={feature.priority}
                disabled={!canEdit || update.isPending}
                onChange={(e) => patch({ priority: e.target.value as Feature['priority'] })}
                sx={{ minWidth: 120 }}
              >
                {PRIORITIES.map((p) => (
                  <MenuItem key={p} value={p} sx={{ textTransform: 'capitalize' }}>
                    {p}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label="Assignee"
                value={feature.assignee_id ?? ''}
                disabled={!canManage || update.isPending}
                onChange={(e) => patch({ assigneeId: e.target.value || undefined })}
                sx={{ minWidth: 160 }}
              >
                <MenuItem value="">Unassigned</MenuItem>
                {(members ?? []).map((m) => (
                  <MenuItem key={m.id} value={m.id}>
                    {m.full_name}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          </Box>

          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Tab label="Details" />
            <Tab label="Checklist" />
            <Tab label="Daily" />
          </Tabs>

          <Box sx={{ p: 2, overflowY: 'auto', flexGrow: 1 }}>
            {tab === 0 && (
              <Stack spacing={2}>
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Description
                  </Typography>
                  <Typography variant="body2">
                    {feature.description || 'No description.'}
                  </Typography>
                </Box>
                <Divider />
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Acceptance criteria
                  </Typography>
                  <Typography variant="body2" whiteSpace="pre-wrap">
                    {feature.acceptance_criteria || 'None specified.'}
                  </Typography>
                </Box>
                <Divider />
                <Stack direction="row" spacing={4}>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Story points
                    </Typography>
                    <Typography variant="body2">{feature.story_points ?? '—'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Estimated hours
                    </Typography>
                    <Typography variant="body2">{feature.estimated_hours ?? '—'}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="caption" color="text.secondary">
                      Due date
                    </Typography>
                    <Typography variant="body2">{feature.due_date ?? '—'}</Typography>
                  </Box>
                </Stack>
                {(feature.pr_link || feature.branch) && (
                  <>
                    <Divider />
                    <Box>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        Development
                      </Typography>
                      {feature.branch && <Typography variant="body2">Branch: {feature.branch}</Typography>}
                      {feature.pr_link && <Typography variant="body2">PR: {feature.pr_link}</Typography>}
                    </Box>
                  </>
                )}
              </Stack>
            )}
            {tab === 1 && <ChecklistPanel featureId={feature.id} canEdit={canEdit} />}
            {tab === 2 && <DailyUpdatesPanel featureId={feature.id} canLog={canLog} />}
          </Box>
        </Box>
      )}
    </Drawer>
  );
}
