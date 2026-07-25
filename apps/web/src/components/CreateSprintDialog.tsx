import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { SPRINT_STATUSES, createSprintSchema, type CreateSprintInput } from '@sprintops/shared';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useCreateSprint } from '../hooks/useSprints.js';

export function CreateSprintDialog({
  projectId,
  open,
  onClose,
}: {
  projectId: string;
  open: boolean;
  onClose: () => void;
}) {
  const create = useCreateSprint(projectId);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateSprintInput>({
    resolver: zodResolver(createSprintSchema),
    defaultValues: { projectId, status: 'planned' },
  });

  const close = () => {
    reset({ projectId, status: 'planned' });
    setError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await create.mutateAsync({
        ...values,
        projectId,
        startDate: values.startDate || undefined,
        endDate: values.endDate || undefined,
      });
      close();
    } catch (e) {
      const err = e as { response?: { data?: { error?: { message?: string } } } };
      setError(err.response?.data?.error?.message ?? 'Could not create the sprint.');
    }
  });

  return (
    <Dialog open={open} onClose={close} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <form onSubmit={onSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>New sprint</DialogTitle>
        <DialogContent>
          <Stack spacing={2.25} mt={0.5}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Sprint name"
              fullWidth
              autoFocus
              {...register('name')}
              error={!!errors.name}
              helperText={errors.name?.message}
            />
            <TextField label="Goal" fullWidth multiline minRows={2} {...register('goal')} />
            <Stack direction="row" spacing={2}>
              <TextField label="Start" type="date" fullWidth InputLabelProps={{ shrink: true }} {...register('startDate')} />
              <TextField label="End" type="date" fullWidth InputLabelProps={{ shrink: true }} {...register('endDate')} />
            </Stack>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Capacity (pts)"
                type="number"
                fullWidth
                {...register('capacityPoints', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
              />
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <TextField select label="Status" fullWidth {...field} value={field.value ?? 'planned'}>
                    {SPRINT_STATUSES.map((s) => (
                      <MenuItem key={s} value={s} sx={{ textTransform: 'capitalize' }}>
                        {s}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={close} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create sprint'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
