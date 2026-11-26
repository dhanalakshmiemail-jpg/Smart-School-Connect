import { Button } from '@mui/material';
import { CheckCircle2, ClipboardList, Hourglass, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser, useSelectedChild } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import EmptyState from '../../components/common/EmptyState';
import { Section } from '../../components/common/PageHeader';
import ProgressRing from '../../components/common/ProgressRing';
import StatCard from '../../components/common/StatCard';
import StatusChip from '../../components/common/StatusChip';
import type { ParentDashboard } from '../../types';
import { dueLabel, greeting, percent, timeAgo } from '../../utils/format';
import styles from './dashboard.module.css';
import HowItWorks from './HowItWorks';

export default function ParentOverview({ data }: { data: ParentDashboard }) {
  const user = useCurrentUser();
  const selected = useSelectedChild();
  const navigate = useNavigate();
  const child = data.children.find((c) => c.id === selected?.id) ?? data.children[0];

  if (!child) {
    return <EmptyState icon={<ClipboardList size={24} />} title="No child is linked to your account yet" text="Ask the school office to link your child to this account." />;
  }
  const total = child.completedSteps + child.pendingSteps;

  return (
    <div className={styles.stack}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.heroTitle}>{greeting()}, {user.name}</h1>
          <p className={styles.heroSub}>Showing {child.name}'s homework{data.children.length > 1 ? '. Use the selector at the top to switch child.' : '.'}</p>
        </div>
        <Button variant="contained" startIcon={<Send size={18} />} onClick={() => navigate('/assignments')}>Plan or release a batch</Button>
      </div>

      <div className={`${cs.grid} ${cs.gridStats}`}>
        <StatCard label="Tasks received" value={child.tasks} icon={<ClipboardList size={18} />} hint="Assigned by teachers" />
        <StatCard label="Released to student" value={child.releasedSteps} icon={<Send size={18} />} tone="accent" hint="Steps the student can see" />
        <StatCard label="Pending steps" value={child.pendingSteps} icon={<Hourglass size={18} />} tone="warning" hint="Not finished yet" />
        <StatCard label="Completed steps" value={child.completedSteps} icon={<CheckCircle2 size={18} />} tone="success" hint="Finished by the student" />
      </div>

      <div className={styles.two}>
        <Section title="Upcoming due dates" action={<Button size="small" onClick={() => navigate('/assignments')}>All assignments</Button>}>
          {child.upcoming.length === 0 ? (
            <EmptyState icon={<CheckCircle2 size={24} />} title="Nothing waiting" text="New homework from teachers will appear here." />
          ) : (
            <ul className={cs.list}>
              {child.upcoming.map((t) => (
                <li key={t.taskId} className={cs.row}>
                  <div className={cs.rowMain}>
                    <p className={cs.rowTitle}>{t.title}</p>
                    <span className={cs.rowMeta}>{t.subject} · {dueLabel(t.dueDate)} · {t.totalSteps === 0 ? 'No steps planned yet' : `${t.completedSteps}/${t.totalSteps} steps done`}</span>
                  </div>
                  <StatusChip status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className={styles.stack}>
          <Section title="Step progress">
            <div className={styles.ringBox}>
              <ProgressRing value={percent(child.completedSteps, total)} label="Steps completed" />
              <p className={styles.ringText}>
                {total === 0 ? 'No steps have been planned yet.' : `${child.completedSteps} of ${total} planned steps are finished.`}
                {child.needsPlanning > 0 && <><br />{child.needsPlanning} task{child.needsPlanning > 1 ? 's need' : ' needs'} a plan.</>}
              </p>
            </div>
          </Section>
          <Section title="Latest teacher messages" action={<Button size="small" onClick={() => navigate('/messages')}>Open messages</Button>}>
            {data.recentMessages.length === 0 ? <p className={cs.rowMeta}>No messages yet.</p> : (
              <div className={cs.list}>
                {data.recentMessages.map((m) => (
                  <div key={m.id} className={styles.msg}><p className={styles.msgFrom}>{m.from} · {timeAgo(m.sentAt)}</p><p className={styles.msgBody}>{m.body}</p></div>
                ))}
              </div>
            )}
          </Section>
        </div>
      </div>
      <HowItWorks role="parent" />
    </div>
  );
}
