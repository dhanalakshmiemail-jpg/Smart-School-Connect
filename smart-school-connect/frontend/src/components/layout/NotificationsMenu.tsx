import { Badge, Button, IconButton, Menu, Tooltip, Typography } from '@mui/material';
import { Bell } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector, useCurrentUser } from '../../app/hooks';
import { setUnread } from '../../features/notifications/notificationsSlice';
import { errorMessage } from '../../services/api';
import { notificationApi } from '../../services/endpoints';
import type { AppNotification } from '../../types';
import { timeAgo } from '../../utils/format';
import styles from './AppShell.module.css';
import { notificationLink } from './navConfig';

export default function NotificationsMenu() {
  const user = useCurrentUser();
  const unread = useAppSelector((s) => s.notifications.unread);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [error, setError] = useState<string | null>(null);

  const open = async (el: HTMLElement) => {
    setAnchor(el);
    try {
      const data = await notificationApi.list();
      setItems(data.items.slice(0, 6));
      dispatch(setUnread(data.unreadCount));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const go = async (n: AppNotification) => {
    setAnchor(null);
    if (!n.readAt) {
      try {
        await notificationApi.read(n.id);
        dispatch(setUnread(Math.max(0, unread - 1)));
      } catch { /* navigation still works */ }
    }
    navigate(notificationLink(n.type, user.role));
  };

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton aria-label={`Notifications, ${unread} unread`} onClick={(e) => open(e.currentTarget)}>
          <Badge badgeContent={unread} color="error" max={9}><Bell size={20} /></Badge>
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} slotProps={{ paper: { sx: { width: 340, maxWidth: '92vw' } } }}>
        <Typography sx={{ px: 2, py: 1, fontWeight: 700 }}>Notifications</Typography>
        {error && <Typography color="error" sx={{ px: 2, py: 1 }} variant="body2">{error}</Typography>}
        {!error && items.length === 0 && <Typography color="text.secondary" sx={{ px: 2, py: 2 }} variant="body2">You are all caught up.</Typography>}
        {items.map((n) => (
          <li key={n.id} style={{ listStyle: 'none' }}>
            <Button fullWidth onClick={() => go(n)} className={styles.notifItem} sx={{ justifyContent: 'flex-start', textAlign: 'left', color: 'text.primary', borderRadius: 0 }}>
              <span className={n.readAt ? styles.readDot : styles.unreadDot} aria-hidden />
              <span>
                <Typography variant="body2" sx={{ fontWeight: n.readAt ? 500 : 700 }}>{n.title}</Typography>
                <Typography variant="caption" color="text.secondary">{n.body} · {timeAgo(n.createdAt)}</Typography>
              </span>
            </Button>
          </li>
        ))}
        <Button fullWidth sx={{ mt: 0.5 }} onClick={() => { setAnchor(null); navigate(user.role === 'student' ? '/updates' : '/notifications'); }}>View all</Button>
      </Menu>
    </>
  );
}
