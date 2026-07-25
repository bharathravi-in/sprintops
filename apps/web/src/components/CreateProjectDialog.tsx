import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Autocomplete,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { PRIORITIES, createProjectSchema, type CreateProjectInput } from '@sprintops/shared';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useCreateProject } from '../hooks/useProjects.js';

const TECH_SUGGESTIONS = ['React', 'Angular', 'Vue', 'Node.js', 'Python', 'Go', 'Flutter', 'Java'];

export function CreateProjectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const create = useCreateProject();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { priority: 'medium', technology: [] },
  });

  const close = () => {
    reset();
    setError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await create.mutateAsync({ ...values, repository: values.repository || undefined });
      close();
    } catch (e) {
      const err = e as { response?: { data?: { error?: { code?: string; message?: string } } } };
      setError(err.response?.data?.error?.message ?? 'Could not create the project.');
    }
  });

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <form onSubmit={onSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>New project</DialogTitle>
        <DialogContent>
          <Stack spacing={2.25} mt={0.5}>
            {error && <Alert severity="error">{error}</Alert>}
            <Stack direction="row" spacing={2}>
              <TextField
                label="Project name"
                fullWidth
                autoFocus
                {...register('name')}
                error={!!errors.name}
                helperText={errors.name?.message}
                onChange={(e) => {
                  register('name').onChange(e);
                  // Auto-suggest a key from the name if the user hasn't typed one.
                  const suggested = e.target.value
                    .replace(/[^a-zA-Z0-9]/g, '')
                    .slice(0, 4)
                    .toUpperCase();
                  if (suggested) setValue('key', suggested);
                }}
              />
              <TextField
                label="Key"
                sx={{ width: 130 }}
                {...register('key')}
                error={!!errors.key}
                helperText={errors.key?.message ?? 'e.g. WEB'}
                inputProps={{ style: { textTransform: 'uppercase' } }}
              />
            </Stack>
            <TextField
              label="Description"
              fullWidth
              multiline
              minRows={2}
              {...register('description')}
              error={!!errors.description}
              helperText={errors.description?.message}
            />
            <Controller
              control={control}
              name="technology"
              render={({ field }) => (
                <Autocomplete
                  multiple
                  freeSolo
                  options={TECH_SUGGESTIONS}
                  value={field.value ?? []}
                  onChange={(_, v) => field.onChange(v)}
                  renderTags={(value, getTagProps) =>
                    value.map((option, index) => (
                      <Chip label={option} size="small" {...getTagProps({ index })} key={option} />
                    ))
                  }
                  renderInput={(params) => (
                    <TextField {...params} label="Technology" placeholder="Add stack…" />
                  )}
                />
              )}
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
              <TextField
                label="Repository URL"
                fullWidth
                placeholder="https://github.com/org/repo"
                {...register('repository')}
                error={!!errors.repository}
                helperText={errors.repository?.message}
              />
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={close} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create project'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
