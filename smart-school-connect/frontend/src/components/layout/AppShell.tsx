import { Avatar, Divider, Drawer, FormControl, IconButton, ListItemIcon, Menu, MenuItem, Select, Tooltip, Typography, useMediaQuery } from '@mui/material';
import { LogOut, Menu as MenuIcon, Moon, Sun, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector, useCurrentUser, useSelectedChild } from '../../app/hooks';
import { selectChild, toggleMode } from '../../app/uiSlice';
import { logout } from '../../features/auth/authSlice';
import { refreshUnread } from '../../features/notifications/notificationsSlice';
import { initials } from '../../utils/format';
import Logo from '../common/Logo';
import styles from './AppShell.module.css';
import NotificationsMenu from './NotificationsMenu';
import { navFor, roleLabel } from './navConfig';

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const user = useCurrentUser();
  return (
    <>
      <div className={styles.brand}><Logo size={34} /></div>
      <nav className={styles.nav} aria-label="Main navigation">
        {navFor(user.role).map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}>
            <Icon size={19} aria-hidden /> {label}
          </NavLink>
        ))}
      </nav>
      <div className={styles.sideFoot}>Connecting Every Classroom. Empowering Every Future.</div>
    </>
  );
}

export default function AppShell() {
  const user = useCurrentUser();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const mode = useAppSelector((s) => s.ui.mode);
  const child = useSelectedChild();
  const desktop = useMediaQuery('(min-width:960px)');
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState<HTMLElement | null>(null);

  // Keep the notification badge fresh.
  useEffect(() => {
    dispatch(refreshUnread());
    const timer = setInterval(() => dispatch(refreshUnread()), 60_000);
    return () => clearInterval(timer);
  }, [dispatch]);

  useEffect(() => setDrawer(false), [location.pathname]);

  const signOut = async () => {
    setMenu(null);
    await dispatch(logout());
    navigate('/login', { replace: true });
  };

  const kids = user.children ?? [];

  return (
    <div className={styles.shell}>
      <a href="#main" className={styles.skip}>Skip to content</a>
      {desktop ? (
        <aside className={styles.sidebar}><SidebarBody /></aside>
      ) : (
        <Drawer open={drawer} onClose={() => setDrawer(false)} ModalProps={{ keepMounted: true }}>
          <div className={styles.sidebarMobile}><SidebarBody onNavigate={() => setDrawer(false)} /></div>
        </Drawer>
      )}

      <div className={styles.main}>
        <header className={styles.topbar}>
          {!desktop && <IconButton aria-label="Open menu" onClick={() => setDrawer(true)}><MenuIcon size={22} /></IconButton>}
          <span className={styles.roleTag}>{roleLabel[user.role]}</span>
          {user.role === 'parent' && kids.length > 1 && child && (
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <Select value={child.id} onChange={(e) => dispatch(selectChild(e.target.value))} inputProps={{ 'aria-label': 'Select child' }}>
                {kids.map((k) => <MenuItem key={k.id} value={k.id}>{k.name}</MenuItem>)}
              </Select>
            </FormControl>
          )}
          <span className={styles.spacer} />
          <Tooltip title={mode === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}>
            <IconButton aria-label="Toggle theme" onClick={() => dispatch(toggleMode())}>{mode === 'light' ? <Moon size={20} /> : <Sun size={20} />}</IconButton>
          </Tooltip>
          <NotificationsMenu />
          <IconButton aria-label="Account menu" onClick={(e) => setMenu(e.currentTarget)} sx={{ p: 0.5 }}>
            <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', color: 'primary.contrastText', fontSize: 14, fontWeight: 700 }}>{initials(user.name)}</Avatar>
          </IconButton>
          <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
            <div style={{ padding: '6px 16px 8px' }}>
              <Typography sx={{ fontWeight: 700 }}>{user.name}</Typography>
              <Typography variant="caption" color="text.secondary">{user.email}</Typography>
            </div>
            <Divider />
            <MenuItem onClick={() => { setMenu(null); navigate('/profile'); }}><ListItemIcon><UserRound size={18} /></ListItemIcon>Profile</MenuItem>
            <MenuItem onClick={signOut}><ListItemIcon><LogOut size={18} /></ListItemIcon>Sign out</MenuItem>
          </Menu>
        </header>
        <main id="main" className={styles.content}><Outlet /></main>
      </div>
    </div>
  );
}
