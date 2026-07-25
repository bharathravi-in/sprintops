import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import DoneRoundedIcon from '@mui/icons-material/DoneRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import ReportProblemRoundedIcon from '@mui/icons-material/ReportProblemRounded';
import {
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useEffect, useState } from 'react';
import { useFeatures } from '../hooks/useFeatures.js';
import { useMembers } from '../hooks/useSprints.js';
import { useStandup, useUpsertEntry } from '../hooks/useStandups.js';
import type { Member } from '../services/users.js';
import { initials } from './featureMeta.js';
import { useAuth } from '../store/AuthContext.js';

export function StandupDrawer({
  projectId,
  standupId,
  onClose,
}: {
  projectId: string;
  standupId: string | null;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { user } = useAuth();
  const { data: standup } = useStandup(standupId);
  const { data: allIssues } = useFeatures(projectId);
  const { data: members } = useMembers();
  const upsert = useUpsertEntry(standupId ?? '', projectId);

  const myEntry = standup?.entries.find((e) => e.user_id === user?.userId);
  const [form, setForm] = useState({ yesterday: '', today: '', blockers: '' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setForm({
      yesterday: myEntry?.yesterday ?? '',
      today: myEntry?.today ?? '',
      blockers: myEntry?.blockers ?? '',
    });
  }, [myEntry?.id, standup?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () =>
    upsert.mutate({
      yesterday: form.yesterday || undefined,
      today: form.today || undefined,
      blockers: form.blockers || undefined,
    });

  // Roster = everyone allocated to the sprint (assignees of its issues) + the
  // facilitator + anyone who already reported.
  const entryByUser = new Map((standup?.entries ?? []).map((e) => [e.user_id, e]));
  const rosterIds = new Set<string>();
  (allIssues ?? []).forEach((f) => {
    if (standup && f.sprint_id === standup.sprint_id && f.assignee_id) rosterIds.add(f.assignee_id);
  });
  if (standup?.facilitator_id) rosterIds.add(standup.facilitator_id);
  (standup?.entries ?? []).forEach((e) => rosterIds.add(e.user_id));
  const roster = [...rosterIds]
    .map((id) => members?.find((m) => m.id === id))
    .filter(Boolean) as Member[];
  const others = roster.filter((m) => m.id !== user?.userId);
  const reportedCount = roster.filter((m) => entryByUser.has(m.id)).length;

  const buildExport = (): string => {
    if (!standup) return '';
    const lines = [
      `Daily Standup — ${standup.sprint_name ?? ''} · ${standup.standup_date}  (${standup.reference})`,
      '',
    ];
    for (const m of roster) {
      const e = entryByUser.get(m.id);
      lines.push(m.full_name);
      if (e && (e.yesterday || e.today || e.blockers)) {
        lines.push(`  Yesterday: ${e.yesterday || '—'}`);
        lines.push(`  Today: ${e.today || '—'}`);
        lines.push(`  Blockers: ${e.blockers || 'None'}`);
      } else {
        lines.push('  (not yet reported)');
      }
      lines.push('');
    }
    return lines.join('\n').trimEnd();
  };

  const copyForChat = async () => {
    try {
      await navigator.clipboard.writeText(buildExport());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — no-op */
    }
  };

  const label = { fontWeight: 600, fontSize: '0.8rem', color: 'text.secondary', mb: 0.5 } as const;

  return (
    <Drawer
      anchor="right"
      open={!!standupId}
      onClose={onClose}
      sx={{ zIndex: (t) => t.zIndex.appBar + 2 }}
      PaperProps={{ sx: { width: { xs: '100%', sm: 540 }, maxWidth: '100%', borderRadius: 0 } }}
    >
      {standup && (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Stack
            direction="row"
            alignItems="center"
            spacing={1}
            sx={{ p: 2, pb: 1.5, borderBottom: 1, borderColor: 'divider' }}
          >
            <GroupsRoundedIcon color="primary" />
            <Box>
              <Typography variant="subtitle2" fontWeight={700}>
                Daily standup
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {standup.reference}
              </Typography>
            </Box>
            <Box flexGrow={1} />
            <Tooltip title="Copy a plain-text summary to paste into Teams / Meet chat">
              <Button
                size="small"
                variant="outlined"
                startIcon={copied ? <DoneRoundedIcon /> : <ContentCopyRoundedIcon />}
                onClick={copyForChat}
                color={copied ? 'success' : 'primary'}
              >
                {copied ? 'Copied' : 'Copy for chat'}
              </Button>
            </Tooltip>
            <IconButton size="small" onClick={onClose}>
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>

          <Box sx={{ px: 2, pt: 2 }}>
            <Stack direction="row" spacing={1} alignItems="center" mb={2} flexWrap="wrap" useFlexGap>
              <Chip label={standup.standup_date} size="small" variant="outlined" />
              {standup.sprint_name && <Chip label={standup.sprint_name} size="small" variant="outlined" />}
              <Chip
                label={standup.status}
                size="small"
                color={standup.status === 'active' ? 'success' : 'default'}
                sx={{ textTransform: 'capitalize' }}
              />
              <Chip label={`${reportedCount}/${roster.length} reported`} size="small" />
            </Stack>
          </Box>

          <Box sx={{ p: 2, overflowY: 'auto', flexGrow: 1 }}>
            {/* My update */}
            <Box
              sx={{
                p: 2,
                mb: 3,
                borderRadius: '6px',
                border: `1px solid ${theme.palette.divider}`,
                bgcolor: alpha(theme.palette.primary.main, 0.04),
              }}
            >
              <Typography variant="subtitle2" mb={1.5}>
                Your update
              </Typography>
              <Stack spacing={1.5}>
                <Box>
                  <Typography sx={label}>Yesterday</Typography>
                  <TextField fullWidth size="small" multiline minRows={2} value={form.yesterday} onChange={(e) => setForm((f) => ({ ...f, yesterday: e.target.value }))} />
                </Box>
                <Box>
                  <Typography sx={label}>Today</Typography>
                  <TextField fullWidth size="small" multiline minRows={2} value={form.today} onChange={(e) => setForm((f) => ({ ...f, today: e.target.value }))} />
                </Box>
                <Box>
                  <Typography sx={label}>Blockers</Typography>
                  <TextField fullWidth size="small" multiline minRows={1} placeholder="Anything in your way?" value={form.blockers} onChange={(e) => setForm((f) => ({ ...f, blockers: e.target.value }))} />
                </Box>
                <Button variant="contained" size="small" onClick={save} disabled={upsert.isPending} sx={{ alignSelf: 'flex-start' }}>
                  {upsert.isPending ? 'Saving…' : myEntry ? 'Update my status' : 'Submit my status'}
                </Button>
              </Stack>
            </Box>

            <Divider textAlign="left" sx={{ mb: 2 }}>
              <Typography variant="caption" color="text.secondary">
                Team ({others.length})
              </Typography>
            </Divider>

            <Stack spacing={2}>
              {others.map((m) => {
                const e = entryByUser.get(m.id);
                const reported = !!e && (!!e.yesterday || !!e.today || !!e.blockers);
                return (
                  <Box
                    key={m.id}
                    sx={{
                      p: 1.5,
                      borderRadius: '6px',
                      border: `1px solid ${theme.palette.divider}`,
                      opacity: reported ? 1 : 0.7,
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" mb={reported ? 1 : 0}>
                      <Avatar sx={{ width: 26, height: 26, fontSize: '0.7rem', bgcolor: reported ? 'primary.main' : 'text.disabled' }}>
                        {initials(m.full_name)}
                      </Avatar>
                      <Typography variant="subtitle2">{m.full_name}</Typography>
                      {!reported && (
                        <Chip label="Not yet reported" size="small" variant="outlined" sx={{ ml: 'auto' }} />
                      )}
                    </Stack>
                    {reported && e && (
                      <>
                        {e.yesterday && (
                          <Typography variant="body2">
                            <Box component="span" sx={{ color: 'text.secondary', fontWeight: 600 }}>Yesterday: </Box>
                            {e.yesterday}
                          </Typography>
                        )}
                        {e.today && (
                          <Typography variant="body2">
                            <Box component="span" sx={{ color: 'text.secondary', fontWeight: 600 }}>Today: </Box>
                            {e.today}
                          </Typography>
                        )}
                        {e.blockers && (
                          <Stack direction="row" spacing={0.5} alignItems="center" mt={0.5} sx={{ color: 'error.main' }}>
                            <ReportProblemRoundedIcon sx={{ fontSize: 15 }} />
                            <Typography variant="body2" fontWeight={600}>
                              {e.blockers}
                            </Typography>
                          </Stack>
                        )}
                      </>
                    )}
                  </Box>
                );
              })}
              {others.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No other members are allocated to this sprint yet. Assign issues to teammates and
                  they'll appear here.
                </Typography>
              )}
            </Stack>
          </Box>
        </Box>
      )}
    </Drawer>
  );
}
