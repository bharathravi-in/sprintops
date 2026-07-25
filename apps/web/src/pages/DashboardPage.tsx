import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import AssignmentTurnedInRoundedIcon from '@mui/icons-material/AssignmentTurnedInRounded';
import BlockRoundedIcon from '@mui/icons-material/BlockRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import PendingActionsRoundedIcon from '@mui/icons-material/PendingActionsRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import {
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { FEATURE_STATUS_META, type FeatureStatus } from '@sprintops/shared';
import { StatCard } from '../components/StatCard.js';
import { STATUS_ACCENT, initials } from '../components/featureMeta.js';
import { useDashboardSummary } from '../hooks/useDashboard.js';
import { useAuth } from '../store/AuthContext.js';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const ACTION_TEXT: Record<string, string> = {
  created: 'created',
  updated: 'updated',
  deleted: 'deleted',
  assigned: 'assigned',
  status_changed: 'moved',
  checklist_updated: 'updated checklist on',
  checklist_item_added: 'added a checklist item to',
  checklist_template_applied: 'applied a template to',
  daily_update_added: 'logged a daily update on',
  standup_blocker: '🚩 flagged a blocker in',
};

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function activityTarget(meta: Record<string, unknown>): string {
  return (
    (meta.title as string) ||
    (meta.name as string) ||
    (meta.key as string) ||
    (meta.reference as string) ||
    ''
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useDashboardSummary();
  const name = (user?.email?.split('@')[0] ?? 'there').replace(/\b\w/g, (c) => c.toUpperCase());

  const sprintPct =
    data?.activeSprint && data.activeSprint.total > 0
      ? (data.activeSprint.done / data.activeSprint.total) * 100
      : 0;

  return (
    <Box>
      <Box mb={3}>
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

      {isLoading ? (
        <Grid container spacing={2.5}>
          {[0, 1, 2, 3].map((i) => (
            <Grid item xs={12} sm={6} md={3} key={i}>
              <Skeleton variant="rounded" height={130} sx={{ borderRadius: 4 }} />
            </Grid>
          ))}
        </Grid>
      ) : (
        <Grid container spacing={2.5}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard index={0} label="Issues in progress" value={data?.counts.inProgress ?? 0} icon={<AssignmentTurnedInRoundedIcon />} color="primary" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard index={1} label="Delayed issues" value={data?.counts.delayed ?? 0} icon={<AccessTimeRoundedIcon />} color="warning" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard index={2} label="Blocked" value={data?.counts.blocked ?? 0} icon={<BlockRoundedIcon />} color="error" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard index={3} label="Velocity (done pts)" value={data?.velocityPoints ?? 0} icon={<TrendingUpRoundedIcon />} color="success" />
          </Grid>
        </Grid>
      )}

      <Grid container spacing={2.5} mt={0.5}>
        {/* Sprint + status breakdown */}
        <Grid item xs={12} md={8}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              {data?.activeSprint ? (
                <>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                    <Box>
                      <Typography variant="h6">{data.activeSprint.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {data.activeSprint.done} of {data.activeSprint.total} features complete
                      </Typography>
                    </Box>
                    <Chip icon={<BoltRoundedIcon />} label="Active" color="success" variant="outlined" />
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={sprintPct}
                    sx={{ height: 8, borderRadius: 4, mb: 3 }}
                  />
                </>
              ) : (
                <Typography variant="h6" mb={2}>
                  Feature breakdown
                </Typography>
              )}

              <Typography variant="subtitle2" color="text.secondary" mb={1.5}>
                By status
              </Typography>
              <Stack spacing={1.75}>
                {(Object.keys(FEATURE_STATUS_META) as FeatureStatus[]).map((s) => {
                  const count = data?.statusBreakdown[s] ?? 0;
                  const total = data?.counts.total || 1;
                  return (
                    <Box key={s}>
                      <Stack direction="row" justifyContent="space-between" mb={0.5}>
                        <Typography variant="body2" color="text.secondary">
                          {FEATURE_STATUS_META[s].label}
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {count}
                        </Typography>
                      </Stack>
                      <LinearProgress
                        variant="determinate"
                        value={(count / total) * 100}
                        sx={{
                          height: 6,
                          borderRadius: 3,
                          bgcolor: alpha(STATUS_ACCENT[s], 0.15),
                          '& .MuiLinearProgress-bar': { backgroundColor: STATUS_ACCENT[s], borderRadius: 3 },
                        }}
                      />
                    </Box>
                  );
                })}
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
                {(data?.recentActivity ?? []).map((a) => (
                  <Stack key={a.id} direction="row" spacing={1.5} alignItems="flex-start">
                    <Avatar sx={{ width: 32, height: 32, fontSize: '0.7rem', fontWeight: 700, bgcolor: 'primary.main' }}>
                      {a.actor_name ? initials(a.actor_name) : '•'}
                    </Avatar>
                    <Box>
                      <Typography variant="body2">
                        <strong>{a.actor_name ?? 'Someone'}</strong> {ACTION_TEXT[a.action] ?? a.action}{' '}
                        {activityTarget(a.metadata) && (
                          <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>
                            {activityTarget(a.metadata)}
                          </Box>
                        )}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {relativeTime(a.created_at)}
                      </Typography>
                    </Box>
                  </Stack>
                ))}
                {(data?.recentActivity ?? []).length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    No activity yet — create a project and features to get started.
                  </Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
