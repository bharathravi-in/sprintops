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
import {
  FEATURE_STATUSES,
  PRIORITIES,
  createFeatureSchema,
  type CreateFeatureInput,
} from '@sprintops/shared';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useCreateFeature } from '../hooks/useFeatures.js';
import { useMembers, useSprints } from '../hooks/useSprints.js';
import { statusLabel } from './featureMeta.js';

export function CreateFeatureDialog({
  projectId,
  open,
  onClose,
}: {
  projectId: string;
  open: boolean;
  onClose: () => void;
}) {
  const create = useCreateFeature(projectId);
  const { data: members } = useMembers();
  const { data: sprints } = useSprints(projectId);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateFeatureInput>({
    resolver: zodResolver(createFeatureSchema),
    defaultValues: { projectId, priority: 'medium', status: 'backlog' },
  });

  const close = () => {
    reset({ projectId, priority: 'medium', status: 'backlog' });
    setError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await create.mutateAsync({
        ...values,
        projectId,
        assigneeId: values.assigneeId || undefined,
        sprintId: values.sprintId || undefined,
      });
      close();
    } catch (e) {
      const err = e as { response?: { data?: { error?: { message?: string } } } };
      setError(err.response?.data?.error?.message ?? 'Could not create the feature.');
    }
  });

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <form onSubmit={onSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>New feature</DialogTitle>
        <DialogContent>
          <Stack spacing={2.25} mt={0.5}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="Title"
              fullWidth
              autoFocus
              {...register('title')}
              error={!!errors.title}
              helperText={errors.title?.message}
            />
            <TextField label="Description" fullWidth multiline minRows={2} {...register('description')} />
            <TextField
              label="Acceptance criteria"
              fullWidth
              multiline
              minRows={2}
              placeholder="Given… when… then…"
              {...register('acceptanceCriteria')}
            />
            <Stack direction="row" spacing={2}>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <TextField select label="Priority" fullWidth {...field} value={field.value ?? 'medium'}>
                    {PRIORITIES.map((p) => (
                      <MenuItem key={p} value={p} sx={{ textTransform: 'capitalize' }}>
                        {p}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <TextField select label="Status" fullWidth {...field} value={field.value ?? 'backlog'}>
                    {FEATURE_STATUSES.map((s) => (
                      <MenuItem key={s} value={s}>
                        {statusLabel(s)}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Stack>
            <Stack direction="row" spacing={2}>
              <Controller
                control={control}
                name="assigneeId"
                render={({ field }) => (
                  <TextField select label="Assignee" fullWidth {...field} value={field.value ?? ''}>
                    <MenuItem value="">Unassigned</MenuItem>
                    {(members ?? []).map((m) => (
                      <MenuItem key={m.id} value={m.id}>
                        {m.full_name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
              <Controller
                control={control}
                name="sprintId"
                render={({ field }) => (
                  <TextField select label="Sprint" fullWidth {...field} value={field.value ?? ''}>
                    <MenuItem value="">Backlog</MenuItem>
                    {(sprints ?? []).map((s) => (
                      <MenuItem key={s.id} value={s.id}>
                        {s.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Stack>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Story points"
                type="number"
                fullWidth
                {...register('storyPoints', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
              />
              <TextField
                label="Estimated hours"
                type="number"
                fullWidth
                {...register('estimatedHours', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={close} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create feature'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
