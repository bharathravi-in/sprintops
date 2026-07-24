import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import { Box, Stack, Typography } from '@mui/material';
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { Logo } from '../components/Logo.js';
import { brandGradient } from '../theme/theme.js';

const HIGHLIGHTS = [
  'Feature-level execution with reusable technical checklists',
  'Daily developer tracking & sprint health at a glance',
  'DORA metrics and engineering delivery analytics',
  'AI-assisted planning, estimates & risk detection',
];

/** Split-screen shell for auth pages: branding panel + form card. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex' }}>
      {/* Branding panel (hidden on small screens) */}
      <Box
        sx={{
          flex: 1.1,
          position: 'relative',
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: 6,
          color: '#fff',
          background: brandGradient,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            opacity: 0.15,
            backgroundImage:
              'radial-gradient(circle at 20% 20%, #fff 0, transparent 40%), radial-gradient(circle at 80% 60%, #fff 0, transparent 35%)',
          }}
        />
        <Box sx={{ position: 'relative' }}>
          <Logo onDark size={30} />
        </Box>

        <Box
          component={motion.div}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          sx={{ position: 'relative', maxWidth: 460 }}
        >
          <Typography variant="h3" sx={{ fontWeight: 800, mb: 2 }}>
            Ship software with complete visibility.
          </Typography>
          <Typography sx={{ opacity: 0.9, mb: 4, fontSize: '1.05rem' }}>
            The engineering delivery platform for modern teams — plan, assign, execute and
            monitor developer work in one place.
          </Typography>
          <Stack spacing={1.5}>
            {HIGHLIGHTS.map((h) => (
              <Stack key={h} direction="row" spacing={1.5} alignItems="center">
                <CheckCircleRoundedIcon sx={{ fontSize: 20, opacity: 0.95 }} />
                <Typography sx={{ opacity: 0.95 }}>{h}</Typography>
              </Stack>
            ))}
          </Stack>
        </Box>

        <Typography variant="body2" sx={{ position: 'relative', opacity: 0.7 }}>
          © {new Date().getFullYear()} SprintOps · Engineering Delivery Platform
        </Typography>
      </Box>

      {/* Form panel */}
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 3, sm: 6 },
          bgcolor: 'background.default',
        }}
      >
        <Box
          component={motion.div}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          sx={{ width: '100%', maxWidth: 400 }}
        >
          <Box sx={{ display: { md: 'none' }, mb: 4 }}>
            <Logo size={28} />
          </Box>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
