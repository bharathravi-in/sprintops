import { alpha, createTheme, type PaletteMode, type Theme } from '@mui/material/styles';

/**
 * SprintOps design system. A single factory produces the light + dark themes
 * from shared tokens so the two modes stay visually consistent.
 * Enterprise white-labeling (Phase 7) overrides `brand` at runtime.
 */
const brand = {
  main: '#4f46e5', // indigo 600
  light: '#6366f1',
  dark: '#4338ca',
};

const RADIUS = 12;

export function getTheme(mode: PaletteMode): Theme {
  const isDark = mode === 'dark';

  const theme = createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? brand.light : brand.main,
        light: brand.light,
        dark: brand.dark,
        contrastText: '#ffffff',
      },
      secondary: { main: '#0ea5e9' },
      success: { main: '#16a34a' },
      warning: { main: '#d97706' },
      error: { main: '#dc2626' },
      info: { main: '#0284c7' },
      divider: isDark ? 'rgba(148,163,184,0.16)' : '#e5e7eb',
      background: {
        default: isDark ? '#0b0f1a' : '#f6f7f9',
        paper: isDark ? '#111827' : '#ffffff',
      },
      text: {
        primary: isDark ? '#e6e9ef' : '#0f172a',
        secondary: isDark ? '#94a3b8' : '#64748b',
      },
    },
    shape: { borderRadius: RADIUS },
    typography: {
      fontFamily:
        'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
      h1: { fontWeight: 700, letterSpacing: '-0.02em' },
      h2: { fontWeight: 700, letterSpacing: '-0.02em' },
      h3: { fontWeight: 700, letterSpacing: '-0.02em' },
      h4: { fontWeight: 700, letterSpacing: '-0.02em' },
      h5: { fontWeight: 600, letterSpacing: '-0.01em' },
      h6: { fontWeight: 600, letterSpacing: '-0.01em' },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
  });

  const softShadow = isDark
    ? '0 1px 2px rgba(0,0,0,0.4), 0 8px 24px rgba(0,0,0,0.35)'
    : '0 1px 2px rgba(16,24,40,0.04), 0 8px 24px rgba(16,24,40,0.06)';

  theme.components = {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: theme.palette.background.default,
          // Refined scrollbars.
          scrollbarColor: `${isDark ? '#334155' : '#cbd5e1'} transparent`,
          '&::-webkit-scrollbar, & *::-webkit-scrollbar': { width: 10, height: 10 },
          '&::-webkit-scrollbar-thumb, & *::-webkit-scrollbar-thumb': {
            borderRadius: 8,
            backgroundColor: isDark ? '#334155' : '#cbd5e1',
            border: '2px solid transparent',
            backgroundClip: 'content-box',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: `1px solid ${theme.palette.divider}`,
          borderRadius: 16,
          boxShadow: softShadow,
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 10, paddingInline: 16, paddingBlock: 8 },
        containedPrimary: {
          boxShadow: `0 1px 2px ${alpha(brand.main, 0.4)}`,
          '&:hover': { boxShadow: `0 4px 12px ${alpha(brand.main, 0.35)}` },
        },
        sizeLarge: { paddingBlock: 11, fontSize: '0.95rem' },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          backgroundColor: isDark ? alpha('#ffffff', 0.02) : '#fff',
        },
      },
    },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          marginInline: 8,
          '&.Mui-selected': {
            backgroundColor: alpha(theme.palette.primary.main, isDark ? 0.18 : 0.1),
            color: theme.palette.primary.main,
            '&:hover': { backgroundColor: alpha(theme.palette.primary.main, isDark ? 0.24 : 0.14) },
            '& .MuiListItemIcon-root': { color: theme.palette.primary.main },
          },
        },
      },
    },
    MuiListItemIcon: { styleOverrides: { root: { minWidth: 38 } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600, borderRadius: 8 } } },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'default' },
      styleOverrides: {
        root: {
          backgroundColor: alpha(theme.palette.background.paper, isDark ? 0.8 : 0.85),
          backdropFilter: 'saturate(180%) blur(8px)',
          borderBottom: `1px solid ${theme.palette.divider}`,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: theme.palette.background.paper,
          borderRight: `1px solid ${theme.palette.divider}`,
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { borderRadius: 8, fontSize: '0.75rem', paddingBlock: 6, paddingInline: 10 },
      },
    },
  };

  return theme;
}

export const brandGradient = `linear-gradient(135deg, ${brand.dark} 0%, ${brand.main} 45%, #7c3aed 100%)`;
