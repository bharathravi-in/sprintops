import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  Link,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  can,
  defaultChildType,
  type Feature,
  type FeatureStatus,
  type FeatureType,
} from '@sprintops/shared';
import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import { CreateFeatureDialog } from '../components/CreateFeatureDialog.js';
import { CreateSprintDialog } from '../components/CreateSprintDialog.js';
import { FeatureBoard } from '../components/FeatureBoard.js';
import { FeatureDetailDrawer } from '../components/FeatureDetailDrawer.js';
import { MeetingsPanel } from '../components/MeetingsPanel.js';
import { StandupDrawer } from '../components/StandupDrawer.js';
import {
  EMPTY_FILTERS,
  FeatureFilterBar,
  applyFeatureFilters,
  type FeatureFilters,
} from '../components/FeatureFilterBar.js';
import {
  PriorityIcon,
  TypeIcon,
  initials,
  memberName,
  statusLabel,
} from '../components/featureMeta.js';
import { useFeatures, useMoveFeature } from '../hooks/useFeatures.js';
import { useMembers, useSprints } from '../hooks/useSprints.js';
import { useProject } from '../hooks/useProjects.js';
import { useStandups, useStartStandup } from '../hooks/useStandups.js';
import { useAuth } from '../store/AuthContext.js';

export function ProjectDetailPage() {
  const theme = useTheme();
  const { id = '' } = useParams();
  const { user } = useAuth();
  const canManage = user ? can(user.role, 'features', 'manage') : false;

  const { data: project, isLoading } = useProject(id);
  const { data: features } = useFeatures(id);
  const { data: sprints } = useSprints(id);
  const { data: members } = useMembers();
  const { data: standups } = useStandups(id);
  const startStandup = useStartStandup(id);
  const move = useMoveFeature(id);

  const [tab, setTab] = useState(0);
  const [featureDialog, setFeatureDialog] = useState(false);
  const [sprintDialog, setSprintDialog] = useState(false);
  const [selected, setSelected] = useState<Feature | null>(null);
  const [filters, setFilters] = useState<FeatureFilters>(EMPTY_FILTERS);
  const [createPreset, setCreatePreset] = useState<{ type?: FeatureType; parentId?: string }>({});
  const [openStandup, setOpenStandup] = useState<string | null>(null);

  const activeSprint = (sprints ?? []).find((s) => s.status === 'active') ?? (sprints ?? [])[0];
  const startTodaysStandup = async () => {
    if (!activeSprint) return;
    const su = await startStandup.mutateAsync({ sprintId: activeSprint.id });
    setOpenStandup(su.id);
  };

  const visibleFeatures = applyFeatureFilters(features ?? [], filters);

  const openCreate = () => {
    setCreatePreset({});
    setFeatureDialog(true);
  };
  const createChild = (parent: Feature) => {
    const childType = defaultChildType(parent.type);
    if (!childType) return;
    setCreatePreset({ type: childType, parentId: parent.id });
    setFeatureDialog(true);
  };

  // Keep the open drawer in sync with refreshed feature data after edits.
  const selectedFeature = selected ? (features?.find((f) => f.id === selected.id) ?? selected) : null;

  const onMove = (featureId: string, status: FeatureStatus) => {
    move.mutate({ id: featureId, move: { status, position: Date.now() } });
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }
  if (!project) return <Alert severity="error">Project not found.</Alert>;

  return (
    <Box>
      <Link
        component={RouterLink}
        to="/projects"
        underline="hover"
        color="text.secondary"
        sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, mb: 2 }}
      >
        <ArrowBackRoundedIcon fontSize="small" /> Projects
      </Link>

      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={2} mb={2}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Box
            sx={{
              px: 1.25,
              py: 0.5,
              borderRadius: 2,
              fontWeight: 800,
              color: 'primary.main',
              bgcolor: alpha(theme.palette.primary.main, 0.12),
            }}
          >
            {project.key}
          </Box>
          <Box>
            <Typography variant="h4">{project.name}</Typography>
            <Typography color="text.secondary">{project.description || 'No description'}</Typography>
          </Box>
        </Stack>
        {canManage && (
          <Stack direction="row" spacing={1.5}>
            <Button variant="outlined" startIcon={<CalendarMonthRoundedIcon />} onClick={() => setSprintDialog(true)}>
              New sprint
            </Button>
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>
              Create
            </Button>
          </Stack>
        )}
      </Stack>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label={`Board`} />
        <Tab label={`List (${features?.length ?? 0})`} />
        <Tab label={`Sprints (${sprints?.length ?? 0})`} />
        <Tab label={`Standups (${standups?.length ?? 0})`} />
        <Tab label="Meetings" />
      </Tabs>

      {tab === 0 && (
        <>
          <FeatureFilterBar filters={filters} onChange={setFilters} members={members} />
          <FeatureBoard
            features={visibleFeatures}
            issues={features}
            members={members}
            onMove={onMove}
            onOpen={setSelected}
          />
        </>
      )}

      {tab === 1 && (
        <>
          <FeatureFilterBar filters={filters} onChange={setFilters} members={members} />
          <Card>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ width: 40 }}>Type</TableCell>
                  <TableCell sx={{ width: 90 }}>Key</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell sx={{ width: 130 }}>Status</TableCell>
                  <TableCell sx={{ width: 60 }} align="center">
                    Priority
                  </TableCell>
                  <TableCell sx={{ width: 200 }}>Assignee</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {visibleFeatures.map((f) => {
                  const assignee = memberName(members, f.assignee_id);
                  return (
                    <TableRow key={f.id} hover sx={{ cursor: 'pointer' }} onClick={() => setSelected(f)}>
                      <TableCell>
                        <TypeIcon type={f.type} />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={700} color="text.secondary">
                          {f.feature_key}
                        </Typography>
                      </TableCell>
                      <TableCell>{f.title}</TableCell>
                      <TableCell>
                        <Chip label={statusLabel(f.status)} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell align="center">
                        <PriorityIcon priority={f.priority} />
                      </TableCell>
                      <TableCell>
                        {assignee ? (
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Avatar sx={{ width: 24, height: 24, fontSize: '0.65rem', bgcolor: 'primary.main' }}>
                              {initials(assignee)}
                            </Avatar>
                            <Typography variant="body2">{assignee}</Typography>
                          </Stack>
                        ) : (
                          <Typography variant="body2" color="text.disabled">
                            Unassigned
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {visibleFeatures.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Typography color="text.secondary" py={2} textAlign="center">
                        {(features ?? []).length === 0 ? 'No features yet.' : 'No features match your filters.'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      {tab === 2 && (
        <Grid container spacing={2.5}>
          {(sprints ?? []).map((s) => (
            <Grid item xs={12} sm={6} md={4} key={s.id}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="h6">{s.name}</Typography>
                    <Chip label={s.status} size="small" color={s.status === 'active' ? 'success' : 'default'} sx={{ textTransform: 'capitalize' }} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ minHeight: 40 }}>
                    {s.goal || 'No goal set.'}
                  </Typography>
                  <Stack direction="row" spacing={2} mt={1.5}>
                    {s.start_date && (
                      <Typography variant="caption" color="text.secondary">
                        {s.start_date} → {s.end_date ?? '…'}
                      </Typography>
                    )}
                    {s.capacity_points != null && (
                      <Typography variant="caption" color="text.secondary">
                        {s.capacity_points} pts capacity
                      </Typography>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
          {(sprints ?? []).length === 0 && (
            <Grid item xs={12}>
              <Typography color="text.secondary" textAlign="center" py={4}>
                No sprints yet.
              </Typography>
            </Grid>
          )}
        </Grid>
      )}

      {tab === 3 && (
        <Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} gap={2} mb={2}>
            <Typography variant="body2" color="text.secondary">
              Daily standups {activeSprint ? `for ${activeSprint.name}` : ''} — each member shares Yesterday / Today / Blockers.
            </Typography>
            <Button
              variant="contained"
              startIcon={<GroupsRoundedIcon />}
              onClick={startTodaysStandup}
              disabled={!activeSprint || startStandup.isPending}
            >
              Start today's standup
            </Button>
          </Stack>
          {!activeSprint && <Alert severity="info">Create a sprint first to run standups.</Alert>}
          <Grid container spacing={2}>
            {(standups ?? []).map((su) => (
              <Grid item xs={12} sm={6} md={4} key={su.id}>
                <Card sx={{ cursor: 'pointer', height: '100%' }} onClick={() => setOpenStandup(su.id)}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                      <Typography variant="subtitle2">{su.standup_date}</Typography>
                      <Chip label={su.status} size="small" color={su.status === 'active' ? 'success' : 'default'} sx={{ textTransform: 'capitalize' }} />
                    </Stack>
                    <Typography variant="caption" color="text.secondary">
                      {su.reference}
                    </Typography>
                    <Stack direction="row" spacing={1} mt={1.5} alignItems="center">
                      <GroupsRoundedIcon sx={{ fontSize: 16 }} color="disabled" />
                      <Typography variant="body2" color="text.secondary">
                        {su.entry_count} reported{su.sprint_name ? ` · ${su.sprint_name}` : ''}
                      </Typography>
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
            {(standups ?? []).length === 0 && activeSprint && (
              <Grid item xs={12}>
                <Typography color="text.secondary" textAlign="center" py={4}>
                  No standups yet. Start today's standup to get going.
                </Typography>
              </Grid>
            )}
          </Grid>
        </Box>
      )}

      {tab === 4 && <MeetingsPanel projectId={id} />}

      <CreateFeatureDialog
        projectId={id}
        open={featureDialog}
        onClose={() => setFeatureDialog(false)}
        presetType={createPreset.type}
        presetParentId={createPreset.parentId}
      />
      <CreateSprintDialog projectId={id} open={sprintDialog} onClose={() => setSprintDialog(false)} />
      <FeatureDetailDrawer
        projectId={id}
        feature={selectedFeature}
        issues={features}
        members={members}
        onClose={() => setSelected(null)}
        onOpenIssue={setSelected}
        onCreateChild={createChild}
      />
      <StandupDrawer projectId={id} standupId={openStandup} onClose={() => setOpenStandup(null)} />
    </Box>
  );
}
