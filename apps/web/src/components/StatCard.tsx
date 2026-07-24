import ArrowDownwardRoundedIcon from '@mui/icons-material/ArrowDownwardRounded';
import ArrowUpwardRoundedIcon from '@mui/icons-material/ArrowUpwardRounded';
import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  color?: 'primary' | 'success' | 'warning' | 'error' | 'info' | 'secondary';
  delta?: { value: string; positive: boolean };
  hint?: string;
  index?: number;
}

export function StatCard({
  label,
  value,
  icon,
  color = 'primary',
  delta,
  hint,
  index = 0,
}: StatCardProps) {
  const theme = useTheme();
  const c = theme.palette[color].main;

  return (
    <Card
      component={motion.div}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
      sx={{ height: '100%' }}
    >
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2.5,
              display: 'grid',
              placeItems: 'center',
              color: c,
              bgcolor: alpha(c, 0.12),
            }}
          >
            {icon}
          </Box>
          {delta && (
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.25}
              sx={{
                px: 0.75,
                py: 0.25,
                borderRadius: 1.5,
                color: delta.positive ? 'success.main' : 'error.main',
                bgcolor: alpha(
                  delta.positive ? theme.palette.success.main : theme.palette.error.main,
                  0.12
                ),
              }}
            >
              {delta.positive ? (
                <ArrowUpwardRoundedIcon sx={{ fontSize: 14 }} />
              ) : (
                <ArrowDownwardRoundedIcon sx={{ fontSize: 14 }} />
              )}
              <Typography variant="caption" fontWeight={700}>
                {delta.value}
              </Typography>
            </Stack>
          )}
        </Stack>
        <Typography variant="h4" sx={{ mt: 2, fontWeight: 700 }}>
          {value}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
            {hint}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
