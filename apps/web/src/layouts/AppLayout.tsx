import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CalendarMonthRoundedIcon from '@mui/icons-material/CalendarMonthRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded';
import SprintRoundedIcon from '@mui/icons-material/DirectionsRunRounded';
import ViewKanbanRoundedIcon from '@mui/icons-material/ViewKanbanRounded';
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { GlobalSearchDialog } from '../components/GlobalSearchDialog.js';
import { Logo } from '../components/Logo.js';
import { NotificationsBell } from '../components/NotificationsBell.js';
import { useColorMode } from '../theme/ColorModeContext.js';
import { useAuth } from '../store/AuthContext.js';

const DRAWER_WIDTH = 260;

interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  soon?: boolean;
}
interface NavGroup {
  heading: string;
  items: NavItem[];
}

// Real routes today: Dashboard + Projects. Others preview the Phase 1 vision.
const NAV: NavGroup[] = [
  {
    heading: 'Overview',
    items: [{ label: 'Dashboard', to: '/', icon: <DashboardRoundedIcon /> }],
  },
  {
    heading: 'Delivery',
    items: [
      { label: 'Projects', to: '/projects', icon: <SpaceDashboardRoundedIcon /> },
      { label: 'Board', to: '/board', icon: <ViewKanbanRoundedIcon />, soon: true },
      { label: 'Sprints', to: '/sprints', icon: <SprintRoundedIcon />, soon: true },
      { label: 'Analytics', to: '/analytics', icon: <InsightsRoundedIcon />, soon: true },
    ],
  },
  {
    heading: 'Team',
    items: [
      { label: 'People', to: '/people', icon: <GroupsRoundedIcon />, soon: true },
      { label: 'Calendar', to: '/calendar', icon: <CalendarMonthRoundedIcon />, soon: true },
    ],
  },
];

function initials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

const roleLabel = (role?: string) =>
  role ? role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const theme = useTheme();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Toolbar sx={{ px: 2.5 }}>
        <Logo size={26} />
      </Toolbar>
      <Box sx={{ flexGrow: 1, overflowY: 'auto', pb: 2 }}>
        {NAV.map((group) => (
          <List
            key={group.heading}
            subheader={
              <ListSubheader
                disableSticky
                sx={{
                  bgcolor: 'transparent',
                  color: 'text.secondary',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  lineHeight: 2.4,
                  px: 3,
                }}
              >
                {group.heading}
              </ListSubheader>
            }
          >
            {group.items.map((item) => {
              const selected = pathname === item.to;
              return (
                <ListItemButton
                  key={item.label}
                  component={item.soon ? 'div' : Link}
                  to={item.soon ? undefined : item.to}
                  selected={selected}
                  disabled={item.soon}
                  onClick={item.soon ? undefined : onNavigate}
                  sx={{ opacity: item.soon ? 0.6 : 1 }}
                >
                  <ListItemIcon>{item.icon}</ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 600 }}
                  />
                  {item.soon && (
                    <Chip
                      label="Soon"
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.65rem',
                        bgcolor: alpha(theme.palette.text.primary, 0.06),
                      }}
                    />
                  )}
                </ListItemButton>
              );
            })}
          </List>
        ))}
      </Box>

      <Box sx={{ p: 2 }}>
        <Box
          sx={{
            p: 1.75,
            borderRadius: 3,
            border: `1px solid ${theme.palette.divider}`,
            background: alpha(theme.palette.primary.main, 0.06),
          }}
        >
          <Box display="flex" alignItems="center" gap={1} mb={0.5}>
            <AutoAwesomeRoundedIcon sx={{ fontSize: 18, color: 'primary.main' }} />
            <Typography variant="subtitle2">Upgrade to Pro</Typography>
          </Box>
          <Typography variant="caption" color="text.secondary">
            Unlock AI planning, Git integration & sprint analytics.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

export function AppLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user, logout } = useAuth();
  const { mode, toggle } = useColorMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  // ⌘K / Ctrl+K opens global search anywhere in the app.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      {/* Top bar */}
      <AppBar position="fixed" sx={{ zIndex: theme.zIndex.drawer + 1 }}>
        <Toolbar sx={{ gap: 1.5 }}>
          {isMobile && (
            <IconButton edge="start" onClick={() => setMobileOpen(true)}>
              <MenuRoundedIcon />
            </IconButton>
          )}

          {/* Search */}
          <Box
            onClick={() => setSearchOpen(true)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              px: 1.5,
              height: 38,
              width: { xs: '100%', sm: 340 },
              borderRadius: 1.5,
              border: `1px solid ${theme.palette.divider}`,
              color: 'text.secondary',
              bgcolor: alpha(theme.palette.text.primary, 0.02),
              cursor: 'pointer',
            }}
          >
            <SearchRoundedIcon fontSize="small" />
            <Typography variant="body2" sx={{ flexGrow: 1 }}>
              Search projects, issues, sprints…
            </Typography>
            <Chip label="⌘K" size="small" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }} />
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <Tooltip title={mode === 'dark' ? 'Light mode' : 'Dark mode'}>
            <IconButton onClick={toggle}>
              {mode === 'dark' ? <LightModeRoundedIcon /> : <DarkModeRoundedIcon />}
            </IconButton>
          </Tooltip>
          <NotificationsBell />

          <Box
            onClick={(e) => setAnchor(e.currentTarget)}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              pl: 1,
              cursor: 'pointer',
              borderRadius: 2,
            }}
          >
            <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: '0.85rem', fontWeight: 700 }}>
              {initials(user?.email?.split('@')[0] ?? 'U')}
            </Avatar>
            <Box sx={{ display: { xs: 'none', sm: 'block' }, lineHeight: 1.1 }}>
              <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: 160 }}>
                {user?.email}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {roleLabel(user?.role)}
              </Typography>
            </Box>
          </Box>
          <Menu
            anchorEl={anchor}
            open={!!anchor}
            onClose={() => setAnchor(null)}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            PaperProps={{ sx: { mt: 1, minWidth: 200, borderRadius: 2 } }}
          >
            <Box sx={{ px: 2, py: 1 }}>
              <Typography variant="subtitle2" noWrap>
                {user?.email}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {roleLabel(user?.role)}
              </Typography>
            </Box>
            <Divider />
            <MenuItem
              onClick={() => {
                toggle();
                setAnchor(null);
              }}
            >
              <ListItemIcon>
                {mode === 'dark' ? <LightModeRoundedIcon fontSize="small" /> : <DarkModeRoundedIcon fontSize="small" />}
              </ListItemIcon>
              {mode === 'dark' ? 'Light mode' : 'Dark mode'}
            </MenuItem>
            <MenuItem onClick={logout} sx={{ color: 'error.main' }}>
              <ListItemIcon>
                <LogoutRoundedIcon fontSize="small" color="error" />
              </ListItemIcon>
              Sign out
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      {isMobile ? (
        <Drawer
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}
        >
          <SidebarContent onNavigate={() => setMobileOpen(false)} />
        </Drawer>
      ) : (
        <Drawer
          variant="permanent"
          sx={{
            width: DRAWER_WIDTH,
            flexShrink: 0,
            '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
          }}
        >
          <SidebarContent />
        </Drawer>
      )}

      {/* Main content */}
      <Box component="main" sx={{ flexGrow: 1, width: 0 }}>
        <Toolbar />
        <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1400, mx: 'auto' }}>
          <Outlet />
        </Box>
      </Box>

      <GlobalSearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </Box>
  );
}
