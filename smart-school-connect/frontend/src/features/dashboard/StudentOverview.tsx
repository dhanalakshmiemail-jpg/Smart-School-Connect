import { Button } from '@mui/material';
import { AlertTriangle, CalendarClock, CheckCircle2, ListChecks } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import EmptyState from '../../components/common/EmptyState';
import { Section } from '../../components/common/PageHeader';
import ProgressRing from '../../components/common/ProgressRing';
import StatCard from '../../components/common/StatCard';
import StatusChip from '../../components/common/StatusChip';
import type { StudentDashboard } from '../../types';
import { dueLabel, greeting, isDueToday, percent, timeAgo } from '../../utils/format';
import styles from './dashboard.module.css';
import HowItWorks from './HowItWorks';

export default function StudentOverview({ data }: { data: StudentDashboard }) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const dueToday = data.upcoming.filter((t) => isDueToday(t.dueDate)).length;
  const first = user.name.split(' ')[0];

  return (
    <div className={styles.stack}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.heroTitle}>{greeting()}, {first}</h1>
          <p className={styles.heroSub}>Here is your school day.</p>
        </div>
        <Button variant="contained" startIcon={<ListChecks size={18} />} onClick={() => navigate('/todo')}>Open my homework</Button>
      </div>

      <div className={`${cs.grid} ${cs.gridStats}`}>
        <StatCard label="Open tasks" value={data.openTasks} icon={<ListChecks size={18} />} hint="Released and not finished" />
        <StatCard label="Due today" value={dueToday} icon={<CalendarClock size={18} />} tone="warning" />
        <StatCard label="Overdue" value={data.counts.overdue} icon={<AlertTriangle size={18} />} tone="error" />
        <StatCard label="Completed tasks" value={data.completedTasks} icon={<CheckCircle2 size={18} />} tone="success" />
      </div>

      <div className={styles.two}>
        <Section title="Upcoming homework" action={<Button size="small" onClick={() => navigate('/todo')}>See all</Button>}>
          {data.upcoming.length === 0 ? (
            <EmptyState icon={<CheckCircle2 size={24} />} title="You are all caught up" text="When a parent releases new steps, they will show up here." />
          ) : (
            <ul className={cs.list}>
              {data.upcoming.slice(0, 5).map((t) => (
                <li key={t.taskId} className={cs.row}>
                  <div className={cs.rowMain}>
                    <p className={cs.rowTitle}>{t.title}</p>
                    <span className={cs.rowMeta}>{t.subject} · {dueLabel(t.dueDate)} · {t.completedSteps}/{t.totalSteps} steps</span>
                  </div>
                  <StatusChip status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </Section>

        <div className={styles.stack}>
          <Section title="Your progress">
            <div className={styles.ringBox}>
              <ProgressRing value={percent(data.completedSteps, data.releasedSteps)} label="Released steps completed" />
              <p className={styles.ringText}>{data.releasedSteps === 0 ? 'No steps released yet.' : `${data.completedSteps} of ${data.releasedSteps} released steps finished.`}</p>
            </div>
          </Section>
          <Section title="Latest update" action={<Button size="small" onClick={() => navigate('/updates')}>All updates</Button>}>
            {data.latestUpdate ? (
              <div className={styles.msg}><p className={styles.msgFrom}>{data.latestUpdate.title}</p><p className={styles.msgBody}>{data.latestUpdate.body} · {timeAgo(data.latestUpdate.createdAt)}</p></div>
            ) : <p className={cs.rowMeta}>No updates yet.</p>}
          </Section>
        </div>
      </div>
      <HowItWorks role="student" />
    </div>
  );
}
