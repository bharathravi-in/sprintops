import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import PlaylistAddCheckRoundedIcon from '@mui/icons-material/PlaylistAddCheckRounded';
import {
  Box,
  Button,
  Checkbox,
  IconButton,
  LinearProgress,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useChecklistMutations, useFeatureChecklist, useTemplates } from '../hooks/useChecklist.js';

export function ChecklistPanel({
  featureId,
  canEdit,
}: {
  featureId: string;
  canEdit: boolean;
}) {
  const { data: items } = useFeatureChecklist(featureId);
  const { data: templates } = useTemplates();
  const { add, apply, toggle, remove } = useChecklistMutations(featureId);
  const [label, setLabel] = useState('');
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);

  const list = items ?? [];
  const done = list.filter((i) => i.is_done).length;
  const pct = list.length ? (done / list.length) * 100 : 0;

  const addItem = () => {
    if (!label.trim()) return;
    add.mutate(label.trim());
    setLabel('');
  };

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
        <Typography variant="subtitle2">
          Technical checklist {list.length > 0 && `· ${done}/${list.length}`}
        </Typography>
        {canEdit && (templates?.length ?? 0) > 0 && (
          <>
            <Button
              size="small"
              startIcon={<PlaylistAddCheckRoundedIcon />}
              onClick={(e) => setMenuAnchor(e.currentTarget)}
            >
              Apply template
            </Button>
            <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
              {(templates ?? []).map((t) => (
                <MenuItem
                  key={t.id}
                  onClick={() => {
                    apply.mutate(t.id);
                    setMenuAnchor(null);
                  }}
                >
                  {t.name}
                </MenuItem>
              ))}
            </Menu>
          </>
        )}
      </Stack>

      {list.length > 0 && (
        <LinearProgress
          variant="determinate"
          value={pct}
          sx={{ height: 6, borderRadius: 3, mb: 1.5 }}
        />
      )}

      <Stack spacing={0.25}>
        {list.map((item) => (
          <Stack key={item.id} direction="row" alignItems="center" sx={{ '&:hover .del': { opacity: 1 } }}>
            <Checkbox
              size="small"
              checked={item.is_done}
              disabled={!canEdit || toggle.isPending}
              onChange={(e) => toggle.mutate({ itemId: item.id, isDone: e.target.checked })}
            />
            <Typography
              variant="body2"
              sx={{
                flexGrow: 1,
                color: item.is_done ? 'text.secondary' : 'text.primary',
                textDecoration: item.is_done ? 'line-through' : 'none',
              }}
            >
              {item.label}
            </Typography>
            {canEdit && (
              <IconButton
                className="del"
                size="small"
                sx={{ opacity: 0, transition: 'opacity .15s' }}
                onClick={() => remove.mutate(item.id)}
              >
                <DeleteOutlineRoundedIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>
        ))}
        {list.length === 0 && (
          <Typography variant="body2" color="text.secondary" py={1}>
            No checklist items yet. Add one or apply a template.
          </Typography>
        )}
      </Stack>

      {canEdit && (
        <Stack direction="row" spacing={1} mt={1.5}>
          <TextField
            size="small"
            fullWidth
            placeholder="Add checklist item…"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
          />
          <IconButton color="primary" onClick={addItem} disabled={!label.trim()}>
            <AddRoundedIcon />
          </IconButton>
        </Stack>
      )}
    </Box>
  );
}
