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

// Jira-like: subtle, mostly-square corners. Base is small so sx `borderRadius`
// multipliers (n × RADIUS) stay tight; component overrides set absolute px.
const RADIUS = 4;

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

  // Subtle elevation for popovers/menus (cards stay flat with a border).
  const popShadow = isDark
    ? '0 4px 12px rgba(0,0,0,0.4)'
    : '0 4px 12px rgba(9,30,66,0.15)';

  theme.components = {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: theme.palette.background.default,
          scrollbarColor: `${isDark ? '#334155' : '#c1c7d0'} transparent`,
          '&::-webkit-scrollbar, & *::-webkit-scrollbar': { width: 10, height: 10 },
          '&::-webkit-scrollbar-thumb, & *::-webkit-scrollbar-thumb': {
            borderRadius: 6,
            backgroundColor: isDark ? '#334155' : '#c1c7d0',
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
          borderRadius: 6,
          boxShadow: 'none',
        },
      },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 8 } },
    },
    MuiMenu: {
      styleOverrides: { paper: { borderRadius: 6, boxShadow: popShadow, border: `1px solid ${theme.palette.divider}` } },
    },
    MuiPopover: {
      styleOverrides: { paper: { borderRadius: 6, boxShadow: popShadow } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 5, paddingInline: 14, paddingBlock: 6 },
        containedPrimary: { boxShadow: 'none', '&:hover': { boxShadow: 'none' } },
        sizeLarge: { paddingBlock: 9, fontSize: '0.9rem' },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 5,
          backgroundColor: isDark ? alpha('#ffffff', 0.02) : '#fff',
        },
      },
    },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 5,
          marginInline: 6,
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
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: 4 },
        sizeSmall: { height: 20, fontSize: '0.7rem' },
        label: { paddingInline: 8 },
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: 'default' },
      styleOverrides: {
        root: {
          backgroundColor: theme.palette.background.paper,
          borderBottom: `1px solid ${theme.palette.divider}`,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: theme.palette.background.paper,
          borderColor: theme.palette.divider,
        },
      },
    },
    MuiDialogTitle: { styleOverrides: { root: { fontSize: '1.05rem', fontWeight: 700 } } },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { borderRadius: 4, fontSize: '0.75rem', paddingBlock: 5, paddingInline: 9 },
      },
    },
  };

  return theme;
}

export const brandGradient = `linear-gradient(135deg, ${brand.dark} 0%, ${brand.main} 45%, #7c3aed 100%)`;
