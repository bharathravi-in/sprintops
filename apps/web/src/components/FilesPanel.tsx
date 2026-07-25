import AttachFileRoundedIcon from '@mui/icons-material/AttachFileRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import ImageRoundedIcon from '@mui/icons-material/ImageRounded';
import InsertDriveFileRoundedIcon from '@mui/icons-material/InsertDriveFileRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import {
  Box,
  Button,
  IconButton,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useRef, useState } from 'react';
import { useAttachmentMutations, useAttachments } from '../hooks/useFiles.js';

function formatSize(bytes: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Attachments on an issue: uploaded files, images, and external links. */
export function FilesPanel({ featureId, canEdit }: { featureId: string; canEdit: boolean }) {
  const theme = useTheme();
  const { data: files } = useAttachments(featureId);
  const { upload, addLink, remove } = useAttachmentMutations(featureId);
  const fileInput = useRef<HTMLInputElement>(null);
  const [linkMode, setLinkMode] = useState(false);
  const [link, setLink] = useState({ fileName: '', url: '' });

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) upload.mutate(f);
    e.target.value = '';
  };

  const submitLink = () => {
    if (!link.fileName.trim() || !link.url.trim()) return;
    addLink.mutate({ fileName: link.fileName.trim(), url: link.url.trim() });
    setLink({ fileName: '', url: '' });
    setLinkMode(false);
  };

  return (
    <Box>
      {canEdit && (
        <Stack direction="row" spacing={1} mb={2}>
          <input ref={fileInput} type="file" hidden onChange={onPick} />
          <Button
            size="small"
            variant="outlined"
            startIcon={<AttachFileRoundedIcon />}
            onClick={() => fileInput.current?.click()}
            disabled={upload.isPending}
          >
            {upload.isPending ? 'Uploading…' : 'Upload file'}
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<LinkRoundedIcon />}
            onClick={() => setLinkMode((v) => !v)}
          >
            Add link
          </Button>
        </Stack>
      )}

      {linkMode && (
        <Stack spacing={1} mb={2}>
          <TextField
            size="small"
            label="Label"
            placeholder="Figma design"
            value={link.fileName}
            onChange={(e) => setLink((l) => ({ ...l, fileName: e.target.value }))}
          />
          <TextField
            size="small"
            label="URL"
            placeholder="https://…"
            value={link.url}
            onChange={(e) => setLink((l) => ({ ...l, url: e.target.value }))}
          />
          <Button size="small" variant="contained" onClick={submitLink} sx={{ alignSelf: 'flex-start' }}>
            Add
          </Button>
        </Stack>
      )}

      <Stack spacing={1}>
        {(files ?? []).map((f) => (
          <Stack
            key={f.id}
            direction="row"
            alignItems="center"
            spacing={1.5}
            sx={{
              p: 1.25,
              borderRadius: '4px',
              border: `1px solid ${theme.palette.divider}`,
              '&:hover .del': { opacity: 1 },
            }}
          >
            {f.kind === 'link' ? (
              <LinkRoundedIcon fontSize="small" color="primary" />
            ) : f.kind === 'image' ? (
              <ImageRoundedIcon fontSize="small" color="secondary" />
            ) : (
              <InsertDriveFileRoundedIcon fontSize="small" color="action" />
            )}
            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              {f.download_url ? (
                <Link href={f.download_url} target="_blank" rel="noopener" underline="hover">
                  <Typography variant="body2" noWrap>
                    {f.file_name}
                  </Typography>
                </Link>
              ) : (
                <Typography variant="body2" noWrap>
                  {f.file_name}
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                {f.uploader_name ?? 'Someone'}
                {f.size_bytes ? ` · ${formatSize(f.size_bytes)}` : ''}
              </Typography>
            </Box>
            {canEdit && (
              <IconButton
                className="del"
                size="small"
                sx={{ opacity: 0, transition: 'opacity .15s' }}
                onClick={() => remove.mutate(f.id)}
              >
                <DeleteOutlineRoundedIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>
        ))}
        {(files ?? []).length === 0 && (
          <Typography variant="body2" color="text.secondary" textAlign="center" py={2}>
            No attachments yet.
          </Typography>
        )}
      </Stack>
    </Box>
  );
}
