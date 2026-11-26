import { Button } from '@mui/material';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useCurrentUser, useToast } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { notificationLink } from '../../components/layout/navConfig';
import { PageHeader, Section } from '../../components/common/PageHeader';
import { ListSkeleton } from '../../components/common/Skeletons';
import { useAsync } from '../../hooks/useAsync';
import { errorMessage } from '../../services/api';
import { notificationApi } from '../../services/endpoints';
import type { AppNotification } from '../../types';
import { timeAgo } from '../../utils/format';
import { setUnread } from './notificationsSlice';

export default function NotificationsPage({ title = 'Notifications' }: { title?: string }) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => notificationApi.list(), []);

  const open = async (n: AppNotification) => {
    if (!n.readAt) {
      try { await notificationApi.read(n.id); } catch { /* still navigate */ }
    }
    navigate(notificationLink(n.type, user.role));
  };

  const readAll = async () => {
    try {
      await notificationApi.readAll();
      dispatch(setUnread(0));
      reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <>
      <PageHeader title={title} subtitle="Recent updates about homework, steps and messages."
        actions={<Button variant="outlined" onClick={readAll} disabled={!data?.unreadCount}>Mark all as read</Button>} />
      <Section>
        {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : !data || data.items.length === 0 ? (
          <EmptyState icon={<Bell size={24} />} title="No notifications yet" text="Updates appear here as homework and messages arrive." />
        ) : (
          <ul className={cs.list}>
            {data.items.map((n) => (
              <li key={n.id} className={cs.row} style={{ cursor: 'pointer', borderColor: n.readAt ? undefined : 'var(--c-primary)' }} onClick={() => open(n)} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && open(n)}>
                <div className={cs.rowMain}>
                  <p className={cs.rowTitle} style={{ fontWeight: n.readAt ? 600 : 800 }}>{n.title}</p>
                  <span className={cs.rowMeta}>{n.body}</span>
                </div>
                <span className={cs.rowMeta}>{timeAgo(n.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
