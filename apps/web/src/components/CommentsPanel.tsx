import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import PushPinRoundedIcon from '@mui/icons-material/PushPinRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { can } from '@sprintops/shared';
import { useState } from 'react';
import { useCommentMutations, useComments } from '../hooks/useCollab.js';
import type { Member } from '../services/users.js';
import { useAuth } from '../store/AuthContext.js';
import { initials } from './featureMeta.js';

function timeAgo(iso: string): string {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function CommentsPanel({
  featureId,
  members,
}: {
  featureId: string;
  members?: Member[];
}) {
  const theme = useTheme();
  const { user } = useAuth();
  const { data: comments } = useComments(featureId);
  const { add, flag } = useCommentMutations(featureId);
  const [body, setBody] = useState('');
  const [mentioned, setMentioned] = useState<Member[]>([]);

  const isManager = user ? can(user.role, 'features', 'manage') : false;

  const submit = async () => {
    if (!body.trim()) return;
    await add.mutateAsync({ body: body.trim(), mentions: mentioned.map((m) => m.id) });
    setBody('');
    setMentioned([]);
  };

  return (
    <Box>
      {/* Composer */}
      <Box
        sx={{
          p: 1.5,
          mb: 2,
          borderRadius: '6px',
          border: `1px solid ${theme.palette.divider}`,
        }}
      >
        <TextField
          fullWidth
          multiline
          minRows={2}
          placeholder="Add a comment…"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          variant="standard"
          InputProps={{ disableUnderline: true }}
        />
        <Stack direction="row" spacing={1} alignItems="center" mt={1}>
          <Autocomplete
            multiple
            size="small"
            options={(members ?? []).filter((m) => m.id !== user?.userId)}
            getOptionLabel={(m) => m.full_name}
            value={mentioned}
            onChange={(_, v) => setMentioned(v)}
            renderTags={(value, getTagProps) =>
              value.map((m, index) => (
                <Chip label={`@${m.full_name}`} size="small" {...getTagProps({ index })} key={m.id} />
              ))
            }
            renderInput={(params) => (
              <TextField {...params} placeholder={mentioned.length ? '' : '@ Mention…'} variant="standard" />
            )}
            sx={{ flexGrow: 1 }}
          />
          <Button
            variant="contained"
            size="small"
            endIcon={<SendRoundedIcon />}
            onClick={submit}
            disabled={!body.trim() || add.isPending}
          >
            Comment
          </Button>
        </Stack>
      </Box>

      {/* Thread */}
      <Stack spacing={1.5}>
        {(comments ?? []).map((c) => {
          const canFlag = isManager || c.author_id === user?.userId;
          return (
            <Box
              key={c.id}
              sx={{
                p: 1.5,
                borderRadius: '6px',
                border: `1px solid ${c.is_pinned ? theme.palette.primary.main : theme.palette.divider}`,
                bgcolor: c.is_resolved ? alpha(theme.palette.success.main, 0.05) : 'transparent',
                opacity: c.is_resolved ? 0.75 : 1,
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                <Avatar sx={{ width: 26, height: 26, fontSize: '0.7rem', bgcolor: 'primary.main' }}>
                  {initials(c.author_name)}
                </Avatar>
                <Typography variant="subtitle2">{c.author_name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {timeAgo(c.created_at)}
                </Typography>
                {c.is_resolved && (
                  <Chip label="Resolved" size="small" color="success" variant="outlined" />
                )}
                <Box flexGrow={1} />
                {canFlag && (
                  <>
                    <Tooltip title={c.is_pinned ? 'Unpin' : 'Pin'}>
                      <IconButton
                        size="small"
                        onClick={() => flag.mutate({ id: c.id, input: { isPinned: !c.is_pinned } })}
                      >
                        {c.is_pinned ? (
                          <PushPinRoundedIcon sx={{ fontSize: 16 }} color="primary" />
                        ) : (
                          <PushPinOutlinedIcon sx={{ fontSize: 16 }} />
                        )}
                      </IconButton>
                    </Tooltip>
                    <Tooltip title={c.is_resolved ? 'Reopen' : 'Resolve'}>
                      <IconButton
                        size="small"
                        onClick={() => flag.mutate({ id: c.id, input: { isResolved: !c.is_resolved } })}
                      >
                        <CheckCircleOutlineRoundedIcon
                          sx={{ fontSize: 16 }}
                          color={c.is_resolved ? 'success' : 'inherit'}
                        />
                      </IconButton>
                    </Tooltip>
                  </>
                )}
              </Stack>
              <Typography variant="body2" whiteSpace="pre-wrap">
                {c.body}
              </Typography>
            </Box>
          );
        })}
        {(comments ?? []).length === 0 && (
          <Typography variant="body2" color="text.secondary" textAlign="center" py={2}>
            No comments yet. Start the discussion.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
