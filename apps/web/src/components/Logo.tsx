import { Box, Typography } from '@mui/material';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import { brandGradient } from '../theme/theme.js';

/** SprintOps wordmark + glyph. `onDark` inverts the wordmark for the branding panel. */
export function Logo({ size = 28, onDark = false }: { size?: number; onDark?: boolean }) {
  return (
    <Box display="flex" alignItems="center" gap={1.25}>
      <Box
        sx={{
          width: size + 8,
          height: size + 8,
          borderRadius: 2,
          display: 'grid',
          placeItems: 'center',
          background: brandGradient,
          color: '#fff',
          boxShadow: '0 4px 12px rgba(79,70,229,0.4)',
          flexShrink: 0,
        }}
      >
        <BoltRoundedIcon sx={{ fontSize: size - 2 }} />
      </Box>
      <Typography
        variant="h6"
        sx={{ fontWeight: 800, letterSpacing: '-0.02em', color: onDark ? '#fff' : 'text.primary' }}
      >
        SprintOps
      </Typography>
    </Box>
  );
}
