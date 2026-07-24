import AddRoundedIcon from '@mui/icons-material/AddRounded';
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded';
import { Box, Button, Card, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

/** Empty-state placeholder until the Projects module lands in Phase 1. */
export function ProjectsPage() {
  const theme = useTheme();
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Box>
          <Typography variant="h4">Projects</Typography>
          <Typography color="text.secondary">
            Organize delivery by product, service or team.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddRoundedIcon />} size="large">
          New project
        </Button>
      </Stack>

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
          <Button variant="contained" startIcon={<AddRoundedIcon />}>
            Create a project
          </Button>
        </Stack>
      </Card>
    </Box>
  );
}
