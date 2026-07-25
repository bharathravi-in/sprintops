import SendRoundedIcon from '@mui/icons-material/SendRounded';
import {
  Box,
  Button,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useCreateDailyUpdate, useFeatureDailyUpdates } from '../hooks/useDaily.js';

export function DailyUpdatesPanel({
  featureId,
  canLog,
}: {
  featureId: string;
  canLog: boolean;
}) {
  const { data: updates } = useFeatureDailyUpdates(featureId);
  const create = useCreateDailyUpdate(featureId);
  const [form, setForm] = useState({ hoursWorked: '', completed: '', blockers: '', tomorrowPlan: '' });

  const submit = async () => {
    if (!form.completed.trim() && !form.hoursWorked) return;
    await create.mutateAsync({
      featureId,
      hoursWorked: form.hoursWorked ? Number(form.hoursWorked) : undefined,
      completed: form.completed || undefined,
      blockers: form.blockers || undefined,
      tomorrowPlan: form.tomorrowPlan || undefined,
    });
    setForm({ hoursWorked: '', completed: '', blockers: '', tomorrowPlan: '' });
  };

  return (
    <Box>
      {canLog && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" mb={1}>
            Log today's update
          </Typography>
          <Stack spacing={1.5}>
            <TextField
              size="small"
              label="Completed today"
              multiline
              minRows={2}
              value={form.completed}
              onChange={(e) => setForm((f) => ({ ...f, completed: e.target.value }))}
            />
            <Stack direction="row" spacing={1.5}>
              <TextField
                size="small"
                label="Hours"
                type="number"
                sx={{ width: 110 }}
                value={form.hoursWorked}
                onChange={(e) => setForm((f) => ({ ...f, hoursWorked: e.target.value }))}
              />
              <TextField
                size="small"
                label="Blockers"
                fullWidth
                value={form.blockers}
                onChange={(e) => setForm((f) => ({ ...f, blockers: e.target.value }))}
              />
            </Stack>
            <TextField
              size="small"
              label="Tomorrow's plan"
              value={form.tomorrowPlan}
              onChange={(e) => setForm((f) => ({ ...f, tomorrowPlan: e.target.value }))}
            />
            <Button
              variant="contained"
              size="small"
              startIcon={<SendRoundedIcon />}
              onClick={submit}
              disabled={create.isPending}
              sx={{ alignSelf: 'flex-start' }}
            >
              Post update
            </Button>
          </Stack>
          <Divider sx={{ mt: 2 }} />
        </Box>
      )}

      <Typography variant="subtitle2" mb={1.5}>
        Timeline
      </Typography>
      <Stack spacing={2}>
        {(updates ?? []).map((u) => (
          <Box key={u.id} sx={{ pl: 2, borderLeft: 2, borderColor: 'primary.main' }}>
            <Stack direction="row" spacing={1} alignItems="baseline">
              <Typography variant="body2" fontWeight={600}>
                {u.update_date}
              </Typography>
              {u.hours_worked != null && (
                <Typography variant="caption" color="text.secondary">
                  {u.hours_worked}h
                </Typography>
              )}
            </Stack>
            {u.completed && <Typography variant="body2">✅ {u.completed}</Typography>}
            {u.blockers && (
              <Typography variant="body2" color="warning.main">
                ⚠ {u.blockers}
              </Typography>
            )}
            {u.tomorrow_plan && (
              <Typography variant="body2" color="text.secondary">
                → {u.tomorrow_plan}
              </Typography>
            )}
          </Box>
        ))}
        {(updates ?? []).length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No daily updates logged yet.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
