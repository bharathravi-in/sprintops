import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import { Avatar, Box, InputAdornment, MenuItem, Stack, TextField } from '@mui/material';
import {
  FEATURE_TYPES,
  FEATURE_TYPE_META,
  PRIORITIES,
} from '@sprintops/shared';
import type { Member } from '../services/users.js';
import { initials } from './featureMeta.js';

export interface FeatureFilters {
  search: string;
  type: string;
  priority: string;
  assignee: string;
}

export const EMPTY_FILTERS: FeatureFilters = { search: '', type: '', priority: '', assignee: '' };

/** Jira-style quick filters for the board & list. */
export function FeatureFilterBar({
  filters,
  onChange,
  members,
}: {
  filters: FeatureFilters;
  onChange: (f: FeatureFilters) => void;
  members?: Member[];
}) {
  const set = (patch: Partial<FeatureFilters>) => onChange({ ...filters, ...patch });

  return (
    <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mb: 2 }}>
      <TextField
        size="small"
        placeholder="Search this board…"
        value={filters.search}
        onChange={(e) => set({ search: e.target.value })}
        sx={{ width: { xs: '100%', sm: 260 } }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon fontSize="small" color="disabled" />
            </InputAdornment>
          ),
        }}
      />
      <TextField
        select
        size="small"
        label="Type"
        value={filters.type}
        onChange={(e) => set({ type: e.target.value })}
        sx={{ minWidth: 120 }}
      >
        <MenuItem value="">All types</MenuItem>
        {FEATURE_TYPES.map((t) => (
          <MenuItem key={t} value={t}>
            {FEATURE_TYPE_META[t].label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        size="small"
        label="Priority"
        value={filters.priority}
        onChange={(e) => set({ priority: e.target.value })}
        sx={{ minWidth: 120 }}
      >
        <MenuItem value="">Any priority</MenuItem>
        {PRIORITIES.map((p) => (
          <MenuItem key={p} value={p} sx={{ textTransform: 'capitalize' }}>
            {p}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        size="small"
        label="Assignee"
        value={filters.assignee}
        onChange={(e) => set({ assignee: e.target.value })}
        sx={{ minWidth: 160 }}
      >
        <MenuItem value="">Anyone</MenuItem>
        <MenuItem value="unassigned">Unassigned</MenuItem>
        {(members ?? []).map((m) => (
          <MenuItem key={m.id} value={m.id}>
            <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
              <Avatar sx={{ width: 20, height: 20, fontSize: '0.6rem', bgcolor: 'primary.main' }}>
                {initials(m.full_name)}
              </Avatar>
              {m.full_name}
            </Box>
          </MenuItem>
        ))}
      </TextField>
    </Stack>
  );
}

/** Apply the quick filters to a feature list. */
export function applyFeatureFilters<
  T extends { title: string; feature_key: string | null; type: string; priority: string; assignee_id: string | null },
>(features: T[], f: FeatureFilters): T[] {
  const q = f.search.trim().toLowerCase();
  return features.filter((feat) => {
    if (q && !`${feat.title} ${feat.feature_key ?? ''}`.toLowerCase().includes(q)) return false;
    if (f.type && feat.type !== f.type) return false;
    if (f.priority && feat.priority !== f.priority) return false;
    if (f.assignee === 'unassigned' && feat.assignee_id) return false;
    if (f.assignee && f.assignee !== 'unassigned' && feat.assignee_id !== f.assignee) return false;
    return true;
  });
}
