import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded';
import DirectionsRunRoundedIcon from '@mui/icons-material/DirectionsRunRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import {
  Box,
  CircularProgress,
  Dialog,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  TextField,
  Typography,
} from '@mui/material';
import type { FeatureType, SearchResultItem } from '@sprintops/shared';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGlobalSearch } from '../hooks/useCollab.js';
import { TypeIcon } from './featureMeta.js';

function ResultIcon({ item }: { item: SearchResultItem }) {
  if (item.kind === 'feature' && item.feature_type) {
    return <TypeIcon type={item.feature_type as FeatureType} />;
  }
  if (item.kind === 'project') return <SpaceDashboardRoundedIcon fontSize="small" color="primary" />;
  if (item.kind === 'sprint') return <DirectionsRunRoundedIcon fontSize="small" color="secondary" />;
  return <ChatBubbleOutlineRoundedIcon fontSize="small" color="disabled" />;
}

/** ⌘K / Ctrl+K global search — projects, issues, sprints, comments. */
export function GlobalSearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const { data, isFetching } = useGlobalSearch(q);

  useEffect(() => {
    if (!open) setQ('');
  }, [open]);

  const go = (item: SearchResultItem) => {
    onClose();
    if (item.project_id) navigate(`/projects/${item.project_id}`);
    else if (item.kind === 'project') navigate(`/projects/${item.id}`);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { position: 'fixed', top: 80, m: 0, width: 'min(600px, 92vw)' } }}
    >
      <Box sx={{ p: 1.5, pb: 0.5 }}>
        <TextField
          fullWidth
          autoFocus
          placeholder="Search projects, issues, sprints, comments…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon color="disabled" />
              </InputAdornment>
            ),
            endAdornment: isFetching ? (
              <InputAdornment position="end">
                <CircularProgress size={16} />
              </InputAdornment>
            ) : undefined,
          }}
        />
      </Box>
      <List sx={{ maxHeight: 380, overflowY: 'auto', pt: 0.5 }}>
        {(data?.results ?? []).map((item) => (
          <ListItemButton key={`${item.kind}-${item.id}`} onClick={() => go(item)}>
            <ListItemIcon sx={{ minWidth: 34 }}>
              <ResultIcon item={item} />
            </ListItemIcon>
            <ListItemText
              primary={item.title}
              secondary={item.subtitle ?? undefined}
              primaryTypographyProps={{ noWrap: true }}
              secondaryTypographyProps={{ noWrap: true }}
            />
            <Typography variant="caption" color="text.disabled" sx={{ textTransform: 'capitalize' }}>
              {item.kind}
            </Typography>
          </ListItemButton>
        ))}
        {q.trim().length >= 2 && !isFetching && (data?.results ?? []).length === 0 && (
          <Typography variant="body2" color="text.secondary" textAlign="center" py={3}>
            No results for “{q}”.
          </Typography>
        )}
        {q.trim().length < 2 && (
          <Typography variant="caption" color="text.secondary" textAlign="center" display="block" py={2}>
            Type at least 2 characters to search
          </Typography>
        )}
      </List>
    </Dialog>
  );
}
