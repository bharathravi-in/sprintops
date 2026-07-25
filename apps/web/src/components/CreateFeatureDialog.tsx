import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  FEATURE_STATUSES,
  FEATURE_TYPE_META,
  PARENT_TYPES,
  PRIORITIES,
  TOP_LEVEL_TYPES,
  canHaveParent,
  childTypesOf,
  createFeatureSchema,
  type CreateFeatureInput,
  type FeatureType,
} from '@sprintops/shared';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useCreateFeature, useFeatures } from '../hooks/useFeatures.js';
import { useMembers, useSprints } from '../hooks/useSprints.js';
import { useProject } from '../hooks/useProjects.js';
import { TypeIcon, statusLabel } from './featureMeta.js';

/** Jira-style "Create issue" — the issue type drives the rest of the form. */
export function CreateFeatureDialog({
  projectId,
  open,
  onClose,
  presetType,
  presetParentId,
}: {
  projectId: string;
  open: boolean;
  onClose: () => void;
  presetType?: FeatureType;
  presetParentId?: string;
}) {
  const create = useCreateFeature(projectId);
  const { data: project } = useProject(projectId);
  const { data: members } = useMembers();
  const { data: sprints } = useSprints(projectId);
  const { data: issues } = useFeatures(projectId);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateFeatureInput>({
    resolver: zodResolver(createFeatureSchema),
    defaultValues: { projectId, type: 'task', priority: 'medium', status: 'backlog' },
  });

  // "Add child" flow: the parent is fixed and the type is constrained to that
  // parent's valid children (e.g. only Subtask under a Story — never Epic).
  const parentIssue = presetParentId ? (issues ?? []).find((i) => i.id === presetParentId) : undefined;
  const isChildFlow = !!presetParentId;
  const typeOptions: FeatureType[] = isChildFlow
    ? parentIssue
      ? childTypesOf(parentIssue.type)
      : ['subtask']
    : TOP_LEVEL_TYPES;

  // Apply presets whenever opened.
  useEffect(() => {
    if (open) {
      reset({
        projectId,
        type: presetType ?? typeOptions[0] ?? 'task',
        parentId: presetParentId,
        priority: 'medium',
        status: 'backlog',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, presetType, presetParentId, projectId]);

  const type = (watch('type') ?? typeOptions[0] ?? 'task') as FeatureType;
  // Top-level story/task/bug may optionally link to an Epic.
  const epicOptions = (issues ?? []).filter((f) => PARENT_TYPES[type].includes(f.type));

  const close = () => {
    reset({ projectId, type: 'task', priority: 'medium', status: 'backlog' });
    setError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await create.mutateAsync({
        ...values,
        projectId,
        parentId: values.parentId || undefined,
        assigneeId: values.assigneeId || undefined,
        sprintId: values.sprintId || undefined,
      });
      close();
    } catch (e) {
      const err = e as { response?: { data?: { error?: { message?: string } } } };
      setError(err.response?.data?.error?.message ?? 'Could not create the issue.');
    }
  });

  const labelSx = { mb: 0.5, fontWeight: 600, fontSize: '0.8rem', color: 'text.secondary' } as const;

  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth>
      <form onSubmit={onSubmit}>
        <DialogTitle>Create issue</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            {error && <Alert severity="error">{error}</Alert>}

            {/* Project (context) */}
            <Box>
              <Typography sx={labelSx}>Project</Typography>
              <Chip
                label={project ? `${project.key} · ${project.name}` : 'Project'}
                size="small"
                variant="outlined"
              />
            </Box>

            {/* Parent (fixed) — only in the "Add child" flow */}
            {isChildFlow && parentIssue && (
              <Box>
                <Typography sx={labelSx}>Parent</Typography>
                <Chip
                  size="small"
                  variant="outlined"
                  icon={<Box sx={{ display: 'inline-flex', ml: 0.5 }}><TypeIcon type={parentIssue.type} size={13} /></Box>}
                  label={`${parentIssue.feature_key} · ${parentIssue.title}`}
                />
              </Box>
            )}

            {/* Issue type — constrained to what's valid in this context */}
            <Box>
              <Typography sx={labelSx}>Issue type</Typography>
              <Controller
                control={control}
                name="type"
                render={({ field }) => (
                  <TextField
                    select
                    fullWidth
                    {...field}
                    value={field.value ?? typeOptions[0]}
                    onChange={(e) => {
                      field.onChange(e);
                      if (!isChildFlow) setValue('parentId', undefined); // reset epic link when type changes
                    }}
                  >
                    {typeOptions.map((t) => (
                      <MenuItem key={t} value={t}>
                        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                          <TypeIcon type={t} />
                          {FEATURE_TYPE_META[t].label}
                        </Box>
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />
            </Box>

            {/* Epic link — top-level Story/Task/Bug may optionally sit under an Epic */}
            {!isChildFlow && canHaveParent(type) && (
              <Box>
                <Typography sx={labelSx}>Epic</Typography>
                <Controller
                  control={control}
                  name="parentId"
                  render={({ field }) => (
                    <TextField select fullWidth {...field} value={field.value ?? ''}>
                      <MenuItem value="">None</MenuItem>
                      {epicOptions.map((p) => (
                        <MenuItem key={p.id} value={p.id}>
                          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
                            <TypeIcon type={p.type} />
                            <span style={{ fontWeight: 700, opacity: 0.7 }}>{p.feature_key}</span>
                            {p.title}
                          </Box>
                        </MenuItem>
                      ))}
                      {epicOptions.length === 0 && (
                        <MenuItem value="" disabled>
                          No epics yet
                        </MenuItem>
                      )}
                    </TextField>
                  )}
                />
              </Box>
            )}

            {/* Summary */}
            <Box>
              <Typography sx={labelSx}>Summary *</Typography>
              <TextField
                fullWidth
                autoFocus
                placeholder="What needs to be done?"
                {...register('title')}
                error={!!errors.title}
                helperText={errors.title?.message}
              />
            </Box>

            {/* Description */}
            <Box>
              <Typography sx={labelSx}>Description</Typography>
              <TextField fullWidth multiline minRows={3} {...register('description')} />
            </Box>

            <Divider />

            {/* Details grid */}
            <Stack direction="row" spacing={2}>
              <Box flex={1}>
                <Typography sx={labelSx}>Assignee</Typography>
                <Controller
                  control={control}
                  name="assigneeId"
                  render={({ field }) => (
                    <TextField select fullWidth {...field} value={field.value ?? ''}>
                      <MenuItem value="">Unassigned</MenuItem>
                      {(members ?? []).map((m) => (
                        <MenuItem key={m.id} value={m.id}>
                          {m.full_name}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Box>
              <Box flex={1}>
                <Typography sx={labelSx}>Priority</Typography>
                <Controller
                  control={control}
                  name="priority"
                  render={({ field }) => (
                    <TextField select fullWidth {...field} value={field.value ?? 'medium'}>
                      {PRIORITIES.map((p) => (
                        <MenuItem key={p} value={p} sx={{ textTransform: 'capitalize' }}>
                          {p}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Box>
            </Stack>

            <Stack direction="row" spacing={2}>
              <Box flex={1}>
                <Typography sx={labelSx}>Sprint</Typography>
                <Controller
                  control={control}
                  name="sprintId"
                  render={({ field }) => (
                    <TextField select fullWidth {...field} value={field.value ?? ''}>
                      <MenuItem value="">Backlog</MenuItem>
                      {(sprints ?? []).map((s) => (
                        <MenuItem key={s.id} value={s.id}>
                          {s.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Box>
              <Box flex={1}>
                <Typography sx={labelSx}>Status</Typography>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <TextField select fullWidth {...field} value={field.value ?? 'backlog'}>
                      {FEATURE_STATUSES.map((s) => (
                        <MenuItem key={s} value={s}>
                          {statusLabel(s)}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Box>
            </Stack>

            <Stack direction="row" spacing={2}>
              <Box flex={1}>
                <Typography sx={labelSx}>Story points</Typography>
                <TextField
                  type="number"
                  fullWidth
                  {...register('storyPoints', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
                />
              </Box>
              <Box flex={1}>
                <Typography sx={labelSx}>Estimated hours</Typography>
                <TextField
                  type="number"
                  fullWidth
                  {...register('estimatedHours', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
                />
              </Box>
            </Stack>

            {/* Acceptance criteria (optional) */}
            <Box>
              <Typography sx={labelSx}>Acceptance criteria</Typography>
              <TextField
                fullWidth
                multiline
                minRows={2}
                placeholder="Given… when… then…"
                {...register('acceptanceCriteria')}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={close} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Creating…' : 'Create'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
