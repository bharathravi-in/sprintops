import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import AssignmentTurnedInRoundedIcon from '@mui/icons-material/AssignmentTurnedInRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { StatCard } from '../components/StatCard.js';
import { useAuth } from '../store/AuthContext.js';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

// Illustrative data — replaced with live sprint/feature data in Phase 1.
const ACTIVITY = [
  { who: 'Leo Lead', action: 'assigned', target: 'Checkout redesign', when: '12m ago', color: 'primary' },
  { who: 'Dev Dana', action: 'completed checklist on', target: 'Auth API', when: '1h ago', color: 'success' },
  { who: 'Ada Admin', action: 'created sprint', target: 'Sprint 14', when: '3h ago', color: 'info' },
  { who: 'Dev Dana', action: 'flagged a blocker on', target: 'Payments webhook', when: '5h ago', color: 'warning' },
] as const;

const CHECKLIST = [
  { label: 'UI implemented', done: true },
  { label: 'API integration', done: true },
  { label: 'Unit tests', done: true },
  { label: 'Error handling', done: false },
  { label: 'Code review', done: false },
  { label: 'QA passed', done: false },
];

export function DashboardPage() {
  const theme = useTheme();
  const { user } = useAuth();
  const name = (user?.email?.split('@')[0] ?? 'there').replace(/\b\w/g, (c) => c.toUpperCase());
  const done = CHECKLIST.filter((c) => c.done).length;

  return (
    <Box>
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        gap={2}
        mb={3}
      >
        <Box>
          <Typography variant="h4">
            {greeting()}, {name} 👋
          </Typography>
          <Typography color="text.secondary">
            {new Date().toLocaleDateString(undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}{' '}
            · Here's what's happening across your teams.
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddRoundedIcon />} size="large">
          New feature
        </Button>
      </Stack>

      {/* KPI row */}
      <Grid container spacing={2.5}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            index={0}
            label="Features in progress"
            value={12}
            icon={<AssignmentTurnedInRoundedIcon />}
            color="primary"
            delta={{ value: '8%', positive: true }}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            index={1}
            label="Delayed features"
            value={3}
            icon={<AccessTimeRoundedIcon />}
            color="warning"
            delta={{ value: '2', positive: false }}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            index={2}
            label="Blocked"
            value={1}
            icon={<BlockRoundedIcon />}
            color="error"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            index={3}
            label="Sprint velocity"
            value="42 pts"
            icon={<TrendingUpRoundedIcon />}
            color="success"
            delta={{ value: '12%', positive: true }}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2.5} mt={0.5}>
        {/* Sprint progress */}
        <Grid item xs={12} md={8}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Box>
                  <Typography variant="h6">Sprint 14 · Web Platform</Typography>
                  <Typography variant="body2" color="text.secondary">
                    6 days remaining · 8 of 12 features complete
                  </Typography>
                </Box>
                <Chip icon={<BoltRoundedIcon />} label="On track" color="success" variant="outlined" />
              </Stack>

              <Stack spacing={2.5} mt={1}>
                {[
                  { label: 'Completed', value: 67, color: theme.palette.success.main },
                  { label: 'In progress', value: 25, color: theme.palette.primary.main },
                  { label: 'Blocked', value: 8, color: theme.palette.error.main },
                ].map((row) => (
                  <Box key={row.label}>
                    <Stack direction="row" justifyContent="space-between" mb={0.5}>
                      <Typography variant="body2" color="text.secondary">
                        {row.label}
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {row.value}%
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={row.value}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        bgcolor: alpha(row.color, 0.15),
                        '& .MuiLinearProgress-bar': { backgroundColor: row.color, borderRadius: 4 },
                      }}
                    />
                  </Box>
                ))}
              </Stack>

              <Divider sx={{ my: 2.5 }} />

              <Typography variant="subtitle2" mb={1.5}>
                Technical checklist · Checkout redesign
              </Typography>
              <Stack spacing={1}>
                <Stack direction="row" alignItems="center" spacing={1} mb={0.5}>
                  <LinearProgress
                    variant="determinate"
                    value={(done / CHECKLIST.length) * 100}
                    sx={{ flexGrow: 1, height: 6, borderRadius: 3 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {done}/{CHECKLIST.length}
                  </Typography>
                </Stack>
                <Grid container spacing={1}>
                  {CHECKLIST.map((item) => (
                    <Grid item xs={12} sm={6} key={item.label}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        {item.done ? (
                          <CheckCircleRoundedIcon sx={{ fontSize: 18, color: 'success.main' }} />
                        ) : (
                          <RadioButtonUncheckedRoundedIcon
                            sx={{ fontSize: 18, color: 'text.disabled' }}
                          />
                        )}
                        <Typography
                          variant="body2"
                          sx={{
                            color: item.done ? 'text.secondary' : 'text.primary',
                            textDecoration: item.done ? 'line-through' : 'none',
                          }}
                        >
                          {item.label}
                        </Typography>
                      </Stack>
                    </Grid>
                  ))}
                </Grid>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Recent activity */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" alignItems="center" spacing={1} mb={2}>
                <PendingActionsRoundedIcon color="action" />
                <Typography variant="h6">Recent activity</Typography>
              </Stack>
              <Stack spacing={2.5}>
                {ACTIVITY.map((a, i) => (
                  <Stack key={i} direction="row" spacing={1.5} alignItems="flex-start">
                    <Avatar
                      sx={{
                        width: 32,
                        height: 32,
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        bgcolor: alpha(theme.palette[a.color].main, 0.15),
                        color: theme.palette[a.color].main,
                      }}
                    >
                      {a.who.split(' ').map((p) => p[0]).join('')}
                    </Avatar>
                    <Box>
                      <Typography variant="body2">
                        <strong>{a.who}</strong> {a.action}{' '}
                        <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>
                          {a.target}
                        </Box>
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {a.when}
                      </Typography>
                    </Box>
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 3 }}>
        Metrics shown are illustrative — live sprint & feature data lands in Phase 1.
      </Typography>
    </Box>
  );
}
