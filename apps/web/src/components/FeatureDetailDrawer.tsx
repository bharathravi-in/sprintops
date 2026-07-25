import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import {
  Box,
  Button,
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
import { alpha, useTheme } from '@mui/material/styles';
import {
  FEATURE_STATUSES,
  FEATURE_TYPES,
  FEATURE_TYPE_META,
  PRIORITIES,
  can,
  canHaveChildren,
  type Feature,
  type UpdateFeatureInput,
} from '@sprintops/shared';
import { useState } from 'react';
import { useUpdateFeature } from '../hooks/useFeatures.js';
import type { Member } from '../services/users.js';
import { useAuth } from '../store/AuthContext.js';
import { ActivityPanel } from './ActivityPanel.js';
import { ChecklistPanel } from './ChecklistPanel.js';
import { CommentsPanel } from './CommentsPanel.js';
import { DailyUpdatesPanel } from './DailyUpdatesPanel.js';
import { FilesPanel } from './FilesPanel.js';
import { TypeIcon, statusLabel } from './featureMeta.js';

// ── Editable "Details" form (remounts per issue via key) ────────────────────
function seed(f: Feature) {
  return {
    description: f.description ?? '',
    acceptanceCriteria: f.acceptance_criteria ?? '',
    storyPoints: f.story_points?.toString() ?? '',
    estimatedHours: f.estimated_hours?.toString() ?? '',
    startDate: f.start_date ?? '',
    dueDate: f.due_date ?? '',
    module: f.module ?? '',
    branch: f.branch ?? '',
    prLink: f.pr_link ?? '',
    buildUrl: f.build_url ?? '',
    deploymentUrl: f.deployment_url ?? '',
  };
}

function EditableDetails({
  feature,
  canEdit,
  onSave,
  saving,
}: {
  feature: Feature;
  canEdit: boolean;
  onSave: (patch: UpdateFeatureInput) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState(() => seed(feature));
  const original = seed(feature);
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== original[k]);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = () =>
    onSave({
      description: form.description,
      acceptanceCriteria: form.acceptanceCriteria,
      module: form.module || undefined,
      branch: form.branch || undefined,
      prLink: form.prLink || undefined,
      buildUrl: form.buildUrl || undefined,
      deploymentUrl: form.deploymentUrl || undefined,
      startDate: form.startDate || undefined,
      dueDate: form.dueDate || undefined,
      storyPoints: form.storyPoints === '' ? undefined : Number(form.storyPoints),
      estimatedHours: form.estimatedHours === '' ? undefined : Number(form.estimatedHours),
    });

  const label = { fontWeight: 600, fontSize: '0.8rem', color: 'text.secondary', mb: 0.5 } as const;

  return (
    <Stack spacing={2}>
      <Box>
        <Typography sx={label}>Description</Typography>
        <TextField fullWidth multiline minRows={3} disabled={!canEdit} placeholder="Add a description…" value={form.description} onChange={set('description')} />
      </Box>
      <Box>
        <Typography sx={label}>Acceptance criteria</Typography>
        <TextField fullWidth multiline minRows={2} disabled={!canEdit} placeholder="Given… when… then…" value={form.acceptanceCriteria} onChange={set('acceptanceCriteria')} />
      </Box>
      <Stack direction="row" spacing={2}>
        <Box flex={1}>
          <Typography sx={label}>Story points</Typography>
          <TextField type="number" fullWidth disabled={!canEdit} value={form.storyPoints} onChange={set('storyPoints')} />
        </Box>
        <Box flex={1}>
          <Typography sx={label}>Estimated hours</Typography>
          <TextField type="number" fullWidth disabled={!canEdit} value={form.estimatedHours} onChange={set('estimatedHours')} />
        </Box>
      </Stack>
      <Stack direction="row" spacing={2}>
        <Box flex={1}>
          <Typography sx={label}>Start date</Typography>
          <TextField type="date" fullWidth disabled={!canEdit} InputLabelProps={{ shrink: true }} value={form.startDate} onChange={set('startDate')} />
        </Box>
        <Box flex={1}>
          <Typography sx={label}>Due date</Typography>
          <TextField type="date" fullWidth disabled={!canEdit} InputLabelProps={{ shrink: true }} value={form.dueDate} onChange={set('dueDate')} />
        </Box>
      </Stack>
      <Box>
        <Typography sx={label}>Module</Typography>
        <TextField fullWidth disabled={!canEdit} placeholder="e.g. Checkout" value={form.module} onChange={set('module')} />
      </Box>
      <Divider textAlign="left">
        <Typography variant="caption" color="text.secondary">
          Development
        </Typography>
      </Divider>
      <Stack direction="row" spacing={2}>
        <Box flex={1}>
          <Typography sx={label}>Branch</Typography>
          <TextField fullWidth disabled={!canEdit} value={form.branch} onChange={set('branch')} />
        </Box>
        <Box flex={1}>
          <Typography sx={label}>PR link</Typography>
          <TextField fullWidth disabled={!canEdit} value={form.prLink} onChange={set('prLink')} />
        </Box>
      </Stack>
      <Stack direction="row" spacing={2}>
        <Box flex={1}>
          <Typography sx={label}>Build URL</Typography>
          <TextField fullWidth disabled={!canEdit} value={form.buildUrl} onChange={set('buildUrl')} />
        </Box>
        <Box flex={1}>
          <Typography sx={label}>Deployment URL</Typography>
          <TextField fullWidth disabled={!canEdit} value={form.deploymentUrl} onChange={set('deploymentUrl')} />
        </Box>
      </Stack>
      {canEdit && (
        <Box>
          <Button variant="contained" size="small" disabled={!dirty || saving} onClick={save}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </Box>
      )}
    </Stack>
  );
}

// ── Child issues ────────────────────────────────────────────────────────────
function ChildIssues({
  feature,
  children,
  canManage,
  onOpenIssue,
  onCreateChild,
}: {
  feature: Feature;
  children: Feature[];
  canManage: boolean;
  onOpenIssue?: (f: Feature) => void;
  onCreateChild?: (parent: Feature) => void;
}) {
  const theme = useTheme();
  if (!canHaveChildren(feature.type)) return null;
  const childLabel = feature.type === 'epic' ? 'Child issues' : 'Subtasks';

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={1}>
        <Typography variant="subtitle2">
          {childLabel} {children.length > 0 && `· ${children.length}`}
        </Typography>
        {canManage && onCreateChild && (
          <Button size="small" startIcon={<AddRoundedIcon />} onClick={() => onCreateChild(feature)}>
            Add
          </Button>
        )}
      </Stack>
      <Stack spacing={0.5}>
        {children.map((c) => (
          <Stack
            key={c.id}
            direction="row"
            alignItems="center"
            spacing={1}
            onClick={() => onOpenIssue?.(c)}
            sx={{
              px: 1,
              py: 0.75,
              borderRadius: '4px',
              cursor: 'pointer',
              '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.06) },
            }}
          >
            <TypeIcon type={c.type} size={14} />
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              {c.feature_key}
            </Typography>
            <Typography variant="body2" noWrap sx={{ flexGrow: 1 }}>
              {c.title}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {statusLabel(c.status)}
            </Typography>
          </Stack>
        ))}
        {children.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No {childLabel.toLowerCase()} yet.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}

export function FeatureDetailDrawer({
  projectId,
  feature,
  issues,
  members,
  onClose,
  onOpenIssue,
  onCreateChild,
}: {
  projectId: string;
  feature: Feature | null;
  issues?: Feature[];
  members?: Member[];
  onClose: () => void;
  onOpenIssue?: (f: Feature) => void;
  onCreateChild?: (parent: Feature) => void;
}) {
  const { user } = useAuth();
  const update = useUpdateFeature(projectId);
  const [tab, setTab] = useState(0);

  const parent = feature?.parent_id ? (issues?.find((i) => i.id === feature.parent_id) ?? null) : null;
  const children = feature ? (issues ?? []).filter((i) => i.parent_id === feature.id) : [];

  const canManage = user ? can(user.role, 'features', 'manage') : false;
  const isAssignee = !!user && feature?.assignee_id === user.userId;
  const canEdit = canManage || isAssignee;
  const canLog = !!user; // anyone can log their own daily update

  const patch = (p: UpdateFeatureInput) => {
    if (feature) update.mutate({ id: feature.id, patch: p });
  };

  return (
    <Drawer
      anchor="right"
      open={!!feature}
      onClose={onClose}
      // Sit above the fixed AppBar so the panel never hides under the header.
      sx={{ zIndex: (t) => t.zIndex.appBar + 2 }}
      PaperProps={{ sx: { width: { xs: '100%', sm: 520 }, maxWidth: '100%', borderRadius: 0 } }}
    >
      {feature && (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ p: 2, pb: 1.5, borderBottom: 1, borderColor: 'divider' }}
          >
            <TypeIcon type={feature.type} />
            <Typography variant="caption" fontWeight={700} color="text.secondary">
              {feature.feature_key}
            </Typography>
            <Box flexGrow={1} />
            <IconButton size="small" onClick={onClose}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>

          <Box sx={{ px: 2, pt: 2 }}>
            {parent && (
              <Stack
                direction="row"
                spacing={0.75}
                alignItems="center"
                mb={0.75}
                onClick={() => onOpenIssue?.(parent)}
                sx={{ cursor: onOpenIssue ? 'pointer' : 'default', width: 'fit-content' }}
              >
                <TypeIcon type={parent.type} size={14} />
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  {parent.feature_key}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 260 }}>
                  {parent.title}
                </Typography>
              </Stack>
            )}
            <Typography variant="h6" mb={2}>
              {feature.title}
            </Typography>

            {/* Quick-edit row */}
            <Stack direction="row" spacing={1.5} mb={2} flexWrap="wrap" useFlexGap>
              <TextField select size="small" label="Type" value={feature.type} disabled={!canEdit || update.isPending} onChange={(e) => patch({ type: e.target.value as Feature['type'] })} sx={{ minWidth: 120 }}>
                {FEATURE_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>
                    {FEATURE_TYPE_META[t].label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField select size="small" label="Status" value={feature.status} disabled={!canEdit || update.isPending} onChange={(e) => patch({ status: e.target.value as Feature['status'] })} sx={{ minWidth: 140 }}>
                {FEATURE_STATUSES.map((s) => (
                  <MenuItem key={s} value={s}>
                    {statusLabel(s)}
                  </MenuItem>
                ))}
              </TextField>
              <TextField select size="small" label="Priority" value={feature.priority} disabled={!canEdit || update.isPending} onChange={(e) => patch({ priority: e.target.value as Feature['priority'] })} sx={{ minWidth: 120 }}>
                {PRIORITIES.map((p) => (
                  <MenuItem key={p} value={p} sx={{ textTransform: 'capitalize' }}>
                    {p}
                  </MenuItem>
                ))}
              </TextField>
              <TextField select size="small" label="Assignee" value={feature.assignee_id ?? ''} disabled={!canManage || update.isPending} onChange={(e) => patch({ assigneeId: e.target.value || undefined })} sx={{ minWidth: 160 }}>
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
            <Tab label="Comments" />
            <Tab label="Checklist" />
            <Tab label="Daily" />
            <Tab label="Files" />
            <Tab label="Activity" />
          </Tabs>

          <Box sx={{ p: 2, overflowY: 'auto', flexGrow: 1 }}>
            {tab === 0 && (
              <Stack spacing={3}>
                <EditableDetails key={feature.id} feature={feature} canEdit={canEdit} onSave={patch} saving={update.isPending} />
                {canHaveChildren(feature.type) && (
                  <>
                    <Divider />
                    <ChildIssues
                      feature={feature}
                      children={children}
                      canManage={canManage}
                      onOpenIssue={onOpenIssue}
                      onCreateChild={onCreateChild}
                    />
                  </>
                )}
              </Stack>
            )}
            {tab === 1 && <CommentsPanel featureId={feature.id} members={members} />}
            {tab === 2 && <ChecklistPanel featureId={feature.id} canEdit={canEdit} />}
            {tab === 3 && <DailyUpdatesPanel featureId={feature.id} canLog={canLog} />}
            {tab === 4 && <FilesPanel featureId={feature.id} canEdit={canEdit} />}
            {tab === 5 && <ActivityPanel entityType="feature" entityId={feature.id} />}
          </Box>
        </Box>
      )}
    </Drawer>
  );
}
