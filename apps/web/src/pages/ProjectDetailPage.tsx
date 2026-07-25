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
import { can, type Feature, type FeatureStatus } from '@sprintops/shared';
import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import { CreateFeatureDialog } from '../components/CreateFeatureDialog.js';
import { CreateSprintDialog } from '../components/CreateSprintDialog.js';
import { FeatureBoard } from '../components/FeatureBoard.js';
import { FeatureDetailDrawer } from '../components/FeatureDetailDrawer.js';
import {
  PRIORITY_COLOR,
  initials,
  memberName,
  statusLabel,
} from '../components/featureMeta.js';
import { useFeatures, useMoveFeature } from '../hooks/useFeatures.js';
import { useMembers, useSprints } from '../hooks/useSprints.js';
import { useProject } from '../hooks/useProjects.js';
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
  const move = useMoveFeature(id);

  const [tab, setTab] = useState(0);
  const [featureDialog, setFeatureDialog] = useState(false);
  const [sprintDialog, setSprintDialog] = useState(false);
  const [selected, setSelected] = useState<Feature | null>(null);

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
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setFeatureDialog(true)}>
              New feature
            </Button>
          </Stack>
        )}
      </Stack>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label={`Board`} />
        <Tab label={`List (${features?.length ?? 0})`} />
        <Tab label={`Sprints (${sprints?.length ?? 0})`} />
      </Tabs>

      {tab === 0 && (
        <FeatureBoard
          features={features ?? []}
          members={members}
          onMove={onMove}
          onOpen={setSelected}
        />
      )}

      {tab === 1 && (
        <Card>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Key</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Priority</TableCell>
                <TableCell>Assignee</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(features ?? []).map((f) => {
                const assignee = memberName(members, f.assignee_id);
                return (
                  <TableRow key={f.id} hover sx={{ cursor: 'pointer' }} onClick={() => setSelected(f)}>
                    <TableCell>
                      <Typography variant="body2" fontWeight={700} color="text.secondary">
                        {f.feature_key}
                      </Typography>
                    </TableCell>
                    <TableCell>{f.title}</TableCell>
                    <TableCell>
                      <Chip label={statusLabel(f.status)} size="small" variant="outlined" />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={f.priority}
                        size="small"
                        color={PRIORITY_COLOR[f.priority]}
                        sx={{ textTransform: 'capitalize' }}
                      />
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
              {(features ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <Typography color="text.secondary" py={2} textAlign="center">
                      No features yet.
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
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

      <CreateFeatureDialog projectId={id} open={featureDialog} onClose={() => setFeatureDialog(false)} />
      <CreateSprintDialog projectId={id} open={sprintDialog} onClose={() => setSprintDialog(false)} />
      <FeatureDetailDrawer
        projectId={id}
        feature={selectedFeature}
        members={members}
        onClose={() => setSelected(null)}
      />
    </Box>
  );
}
