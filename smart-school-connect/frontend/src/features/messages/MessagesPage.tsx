import { Button, Dialog, DialogContent, DialogTitle, MenuItem, TextField, useMediaQuery } from '@mui/material';
import { ArrowLeft, Megaphone, MessageSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppDispatch, useCurrentUser, useToast } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { ListSkeleton } from '../../components/common/Skeletons';
import { useAsync } from '../../hooks/useAsync';
import { classApi, messageApi } from '../../services/endpoints';
import { refreshUnread } from '../notifications/notificationsSlice';
import { formatDateTime, initials, timeAgo } from '../../utils/format';
import Composer from './Composer';
import styles from './messages.module.css';

export default function MessagesPage() {
  const user = useCurrentUser();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const location = useLocation();
  const narrow = useMediaQuery('(max-width:900px)');
  const isTeacher = user.role === 'teacher';

  const conversations = useAsync(() => messageApi.conversations(), []);
  const [selected, setSelected] = useState<string | null>(null);
  const thread = useAsync(() => (selected ? messageApi.thread(selected) : Promise.resolve(null)), [selected]);

  const [announce, setAnnounce] = useState(false);
  const [classId, setClassId] = useState('');
  const classes = useAsync(() => (isTeacher ? classApi.list() : Promise.resolve([])), [isTeacher]);
  const draftFromAi = (location.state as { draft?: string } | null)?.draft;

  // A draft sent over from the AI Assistant opens the class announcement form.
  useEffect(() => {
    if (draftFromAi && isTeacher) setAnnounce(true);
  }, [draftFromAi, isTeacher]);
  useEffect(() => {
    if (!classId && classes.data?.length) setClassId(classes.data[0].id);
  }, [classes.data, classId]);

  // Opening a thread marks its incoming messages as read.
  useEffect(() => {
    if (!selected || !thread.data) return;
    const hasUnread = thread.data.messages.some((m) => !m.mine && !m.readAt);
    if (hasUnread) messageApi.markRead(selected).then(() => { conversations.reload(); dispatch(refreshUnread()); }).catch(() => undefined);
  }, [thread.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Light polling so new replies show up without a refresh.
  useEffect(() => {
    const t = setInterval(() => { conversations.reload(); if (selected) thread.reload(); }, 30_000);
    return () => clearInterval(t);
  }, [selected]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendOne = async (d: { body: string; subject: string; aiAssisted: boolean }) => {
    await messageApi.send({ recipientIds: [selected!], body: d.body, subject: d.subject || undefined, aiAssisted: d.aiAssisted });
    thread.reload();
    conversations.reload();
  };

  const sendClass = async (d: { body: string; subject: string; aiAssisted: boolean }) => {
    const res = await messageApi.send({ classId, body: d.body, subject: d.subject || undefined, aiAssisted: d.aiAssisted });
    toast(`Message sent to ${res.sentTo} parent${res.sentTo === 1 ? '' : 's'}.`);
    setAnnounce(false);
    conversations.reload();
    thread.reload();
  };

  const showList = !narrow || !selected;
  const showThread = !narrow || Boolean(selected);

  return (
    <>
      <PageHeader title="Messages" subtitle={isTeacher ? 'Talk to the parents of students in your classes. Each parent has a private conversation.' : "Talk to your child's teachers."}
        actions={isTeacher ? <Button variant="contained" startIcon={<Megaphone size={18} />} onClick={() => setAnnounce(true)}>Message a whole class</Button> : undefined} />

      <div className={styles.layout}>
        {showList && (
          <div className={styles.pane}>
            <div className={styles.paneHead}>Conversations</div>
            {conversations.loading && !conversations.data ? <div style={{ padding: 12 }}><ListSkeleton rows={4} /></div> : conversations.error && !conversations.data ? (
              <div style={{ padding: 12 }}><ErrorState message={conversations.error} onRetry={conversations.reload} /></div>
            ) : (conversations.data ?? []).length === 0 ? (
              <EmptyState icon={<MessageSquare size={24} />} title="No contacts yet" text="People linked to your classes or children will appear here." />
            ) : (
              <ul className={styles.convList}>
                {conversations.data!.map((c) => (
                  <li key={c.contact.id}>
                    <button className={`${styles.conv} ${selected === c.contact.id ? styles.convActive : ''}`} onClick={() => setSelected(c.contact.id)} aria-current={selected === c.contact.id}>
                      <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--c-primary-soft)', color: 'var(--c-primary)', display: 'grid', placeItems: 'center', fontWeight: 700, flex: 'none' }}>{initials(c.contact.name)}</span>
                      <span style={{ minWidth: 0, flex: 1 }}>
                        <p className={styles.convName}>{c.contact.name}</p>
                        <p className={styles.convMeta}>{c.contact.context}</p>
                        <p className={styles.convMeta}>{c.lastMessage ? `${c.lastMessage.mine ? 'You: ' : ''}${c.lastMessage.body}` : 'No messages yet'}</p>
                      </span>
                      {c.unread > 0 && <span className={styles.badge} aria-label={`${c.unread} unread`}>{c.unread}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {showThread && (
          <div className={styles.pane}>
            {!selected ? (
              <div className={styles.empty}><EmptyState icon={<MessageSquare size={24} />} title="Choose a conversation" text="Pick someone on the left to read and reply." /></div>
            ) : (
              <>
                <div className={styles.paneHead}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {narrow && <Button size="small" onClick={() => setSelected(null)} startIcon={<ArrowLeft size={16} />}>Back</Button>}
                    {thread.data?.contact.name ?? 'Loading...'}
                  </span>
                  <span className={cs.rowMeta}>{thread.data?.contact.context}</span>
                </div>
                <div className={styles.thread} aria-live="polite">
                  {thread.loading && !thread.data ? <ListSkeleton rows={3} /> : thread.error && !thread.data ? <ErrorState message={thread.error} onRetry={thread.reload} /> : thread.data!.messages.length === 0 ? (
                    <p className={cs.rowMeta} style={{ margin: 'auto' }}>No messages yet. Say hello below.</p>
                  ) : thread.data!.messages.map((m) => (
                    <div key={m.id} className={`${styles.bubble} ${m.mine ? styles.mine : styles.theirs}`}>
                      {m.subject && <span className={styles.subject}>{m.subject}</span>}
                      {m.body}
                      <span className={styles.stamp}>{formatDateTime(m.sentAt)}{m.mine && (m.readAt ? ` · Read ${timeAgo(m.readAt)}` : ' · Sent')}{m.aiAssisted && ' · AI-assisted'}</span>
                    </div>
                  ))}
                </div>
                <Composer key={selected} canUseAi={isTeacher} showSubject={false} onSend={sendOne} />
              </>
            )}
          </div>
        )}
      </div>

      <Dialog open={announce} onClose={() => setAnnounce(false)} fullWidth maxWidth="sm">
        <DialogTitle>Message every parent in a class</DialogTitle>
        <DialogContent sx={{ pt: '8px !important' }}>
          <TextField select fullWidth size="small" label="Class" value={classId} onChange={(e) => setClassId(e.target.value)} sx={{ mb: 1 }} helperText="Each parent receives their own private copy.">
            {(classes.data ?? []).map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
          </TextField>
          <Composer canUseAi showSubject initialBody={draftFromAi ?? ''} initialAi={Boolean(draftFromAi)} sendLabel="Send to class" onSend={sendClass} />
        </DialogContent>
      </Dialog>
    </>
  );
}
