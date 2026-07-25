import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EventNoteRoundedIcon from '@mui/icons-material/EventNoteRounded';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import {
  MEETING_KINDS,
  MEETING_KIND_META,
  can,
  type MeetingKind,
  type MeetingNote,
} from '@sprintops/shared';
import { useState } from 'react';
import { useCreateMeeting, useMeetings } from '../hooks/useFiles.js';
import { useSprints } from '../hooks/useSprints.js';
import { useAuth } from '../store/AuthContext.js';

function MeetingCard({ note, onOpen }: { note: MeetingNote; onOpen: () => void }) {
  const meta = MEETING_KIND_META[note.kind];
  return (
    <Card sx={{ height: '100%', cursor: 'pointer' }} onClick={onOpen}>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
          <Chip
            label={meta.label}
            size="small"
            sx={{ bgcolor: alpha(meta.color, 0.15), color: meta.color, fontWeight: 700 }}
          />
          <Typography variant="caption" color="text.secondary">
            {note.meeting_date}
          </Typography>
        </Stack>
        <Typography variant="subtitle2" gutterBottom>
          {note.title}
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {note.notes || note.agenda || 'No notes recorded.'}
        </Typography>
      </CardContent>
    </Card>
  );
}

export function MeetingsPanel({ projectId }: { projectId: string }) {
  const { user } = useAuth();
  const { data: notes } = useMeetings(projectId);
  const { data: sprints } = useSprints(projectId);
  const create = useCreateMeeting(projectId);
  const canManage = user ? can(user.role, 'projects', 'manage') : false;

  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<MeetingNote | null>(null);
  const [form, setForm] = useState({
    kind: 'planning' as MeetingKind,
    title: '',
    sprintId: '',
    agenda: '',
    notes: '',
    actionItems: '',
  });

  const submit = async () => {
    if (!form.title.trim()) return;
    await create.mutateAsync({
      projectId,
      kind: form.kind,
      title: form.title.trim(),
      sprintId: form.sprintId || undefined,
      agenda: form.agenda || undefined,
      notes: form.notes || undefined,
      actionItems: form.actionItems || undefined,
    });
    setForm({ kind: 'planning', title: '', sprintId: '', agenda: '', notes: '', actionItems: '' });
    setOpen(false);
  };

  const label = { fontWeight: 600, fontSize: '0.8rem', color: 'text.secondary', mb: 0.5 } as const;

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Typography variant="body2" color="text.secondary">
          Sprint planning, reviews and retrospectives — agenda, notes and action items.
        </Typography>
        {canManage && (
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setOpen(true)}>
            New meeting note
          </Button>
        )}
      </Stack>

      <Grid container spacing={2}>
        {(notes ?? []).map((n) => (
          <Grid item xs={12} sm={6} md={4} key={n.id}>
            <MeetingCard note={n} onOpen={() => setViewing(n)} />
          </Grid>
        ))}
        {(notes ?? []).length === 0 && (
          <Grid item xs={12}>
            <Stack alignItems="center" py={5} spacing={1}>
              <EventNoteRoundedIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
              <Typography color="text.secondary">No meeting notes yet.</Typography>
            </Stack>
          </Grid>
        )}
      </Grid>

      {/* Create dialog */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>New meeting note</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Stack direction="row" spacing={2}>
              <Box flex={1}>
                <Typography sx={label}>Type</Typography>
                <TextField
                  select
                  fullWidth
                  value={form.kind}
                  onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value as MeetingKind }))}
                >
                  {MEETING_KINDS.map((k) => (
                    <MenuItem key={k} value={k}>
                      {MEETING_KIND_META[k].label}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <Box flex={1}>
                <Typography sx={label}>Sprint</Typography>
                <TextField
                  select
                  fullWidth
                  value={form.sprintId}
                  onChange={(e) => setForm((f) => ({ ...f, sprintId: e.target.value }))}
                >
                  <MenuItem value="">None</MenuItem>
                  {(sprints ?? []).map((s) => (
                    <MenuItem key={s.id} value={s.id}>
                      {s.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
            </Stack>
            <Box>
              <Typography sx={label}>Title *</Typography>
              <TextField
                fullWidth
                autoFocus
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </Box>
            <Box>
              <Typography sx={label}>Agenda</Typography>
              <TextField
                fullWidth
                multiline
                minRows={2}
                value={form.agenda}
                onChange={(e) => setForm((f) => ({ ...f, agenda: e.target.value }))}
              />
            </Box>
            <Box>
              <Typography sx={label}>Notes</Typography>
              <TextField
                fullWidth
                multiline
                minRows={4}
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </Box>
            <Box>
              <Typography sx={label}>Action items</Typography>
              <TextField
                fullWidth
                multiline
                minRows={2}
                placeholder="- Owner: task"
                value={form.actionItems}
                onChange={(e) => setForm((f) => ({ ...f, actionItems: e.target.value }))}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button variant="contained" onClick={submit} disabled={create.isPending}>
            {create.isPending ? 'Saving…' : 'Save note'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View dialog */}
      <Dialog open={!!viewing} onClose={() => setViewing(null)} maxWidth="sm" fullWidth>
        {viewing && (
          <>
            <DialogTitle>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  label={MEETING_KIND_META[viewing.kind].label}
                  size="small"
                  sx={{
                    bgcolor: alpha(MEETING_KIND_META[viewing.kind].color, 0.15),
                    color: MEETING_KIND_META[viewing.kind].color,
                    fontWeight: 700,
                  }}
                />
                <span>{viewing.title}</span>
              </Stack>
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2}>
                <Typography variant="caption" color="text.secondary">
                  {viewing.meeting_date}
                </Typography>
                {viewing.agenda && (
                  <Box>
                    <Typography sx={label}>Agenda</Typography>
                    <Typography variant="body2" whiteSpace="pre-wrap">
                      {viewing.agenda}
                    </Typography>
                  </Box>
                )}
                {viewing.notes && (
                  <Box>
                    <Typography sx={label}>Notes</Typography>
                    <Typography variant="body2" whiteSpace="pre-wrap">
                      {viewing.notes}
                    </Typography>
                  </Box>
                )}
                {viewing.action_items && (
                  <Box>
                    <Typography sx={label}>Action items</Typography>
                    <Typography variant="body2" whiteSpace="pre-wrap">
                      {viewing.action_items}
                    </Typography>
                  </Box>
                )}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2 }}>
              <Button onClick={() => setViewing(null)}>Close</Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
}
