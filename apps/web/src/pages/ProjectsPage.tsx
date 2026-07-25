import AddRoundedIcon from '@mui/icons-material/AddRounded';
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded';
import {
  Alert,
  Box,
  Button,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Grid,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { can, type Priority, type Project, type ProjectStatus } from '@sprintops/shared';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { CreateProjectDialog } from '../components/CreateProjectDialog.js';
import { useProjects } from '../hooks/useProjects.js';
import { useAuth } from '../store/AuthContext.js';

const STATUS_COLOR: Record<ProjectStatus, 'default' | 'success' | 'warning' | 'info'> = {
  planning: 'default',
  active: 'success',
  on_hold: 'warning',
  completed: 'info',
  archived: 'default',
};
const PRIORITY_COLOR: Record<Priority, 'default' | 'info' | 'warning' | 'error'> = {
  low: 'default',
  medium: 'info',
  high: 'warning',
  critical: 'error',
};

function ProjectCard({ project }: { project: Project }) {
  const theme = useTheme();
  return (
    <Card sx={{ height: '100%' }}>
      <CardActionArea component={RouterLink} to={`/projects/${project.id}`} sx={{ height: '100%', alignItems: 'stretch' }}>
        <CardContent>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
            <Box
              sx={{
                px: 1,
                py: 0.25,
                borderRadius: 1.5,
                fontWeight: 700,
                fontSize: '0.75rem',
                letterSpacing: '0.04em',
                color: 'primary.main',
                bgcolor: alpha(theme.palette.primary.main, 0.12),
              }}
            >
              {project.key}
            </Box>
            <Chip
              label={project.status.replace('_', ' ')}
              size="small"
              color={STATUS_COLOR[project.status]}
              variant="outlined"
              sx={{ textTransform: 'capitalize' }}
            />
          </Stack>
          <Typography variant="h6" noWrap>
            {project.name}
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mb: 2,
              minHeight: 40,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {project.description || 'No description yet.'}
          </Typography>
          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap mb={1.5}>
            {project.technology.slice(0, 4).map((t) => (
              <Chip key={t} label={t} size="small" variant="outlined" />
            ))}
          </Stack>
          <Chip
            label={`${project.priority} priority`}
            size="small"
            color={PRIORITY_COLOR[project.priority]}
            sx={{ textTransform: 'capitalize' }}
          />
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export function ProjectsPage() {
  const theme = useTheme();
  const { user } = useAuth();
  const { data: projects, isLoading, isError } = useProjects();
  const [dialogOpen, setDialogOpen] = useState(false);
  const canManage = user ? can(user.role, 'projects', 'manage') : false;

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4">Projects</Typography>
          <Typography color="text.secondary">
            Organize delivery by product, service or team.
          </Typography>
        </Box>
        {canManage && (
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            size="large"
            onClick={() => setDialogOpen(true)}
          >
            New project
          </Button>
        )}
      </Stack>

      {isError && <Alert severity="error">Could not load projects. Please try again.</Alert>}

      {isLoading && (
        <Grid container spacing={2.5}>
          {[0, 1, 2].map((i) => (
            <Grid item xs={12} sm={6} md={4} key={i}>
              <Skeleton variant="rounded" height={200} sx={{ borderRadius: 4 }} />
            </Grid>
          ))}
        </Grid>
      )}

      {!isLoading && projects && projects.length === 0 && (
        <Card>
          <Stack alignItems="center" textAlign="center" spacing={2} sx={{ py: 8, px: 3 }}>
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: 4,
                display: 'grid',
                placeItems: 'center',
                color: 'primary.main',
                bgcolor: alpha(theme.palette.primary.main, 0.12),
              }}
            >
              <SpaceDashboardRoundedIcon sx={{ fontSize: 34 }} />
            </Box>
            <Box>
              <Typography variant="h6">No projects yet</Typography>
              <Typography color="text.secondary" sx={{ maxWidth: 420 }}>
                Create your first project to start planning sprints, assigning features and
                tracking daily engineering progress.
              </Typography>
            </Box>
            {canManage && (
              <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialogOpen(true)}>
                Create a project
              </Button>
            )}
          </Stack>
        </Card>
      )}

      {!isLoading && projects && projects.length > 0 && (
        <Grid container spacing={2.5}>
          {projects.map((p) => (
            <Grid item xs={12} sm={6} md={4} key={p.id}>
              <ProjectCard project={p} />
            </Grid>
          ))}
        </Grid>
      )}

      <CreateProjectDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </Box>
  );
}
