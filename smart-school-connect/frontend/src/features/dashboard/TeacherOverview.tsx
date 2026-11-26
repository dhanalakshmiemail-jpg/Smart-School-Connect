import { Button, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { AlertTriangle, BookOpenCheck, CheckCircle2, Clock, Loader, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import EmptyState from '../../components/common/EmptyState';
import { Section } from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import StatusBar from '../../components/common/StatusBar';
import type { TeacherDashboard } from '../../types';
import { dueLabel, formatDateTime, greeting, timeAgo } from '../../utils/format';
import styles from './dashboard.module.css';
import HowItWorks from './HowItWorks';

export default function TeacherOverview({ data }: { data: TeacherDashboard }) {
  const user = useCurrentUser();
  const navigate = useNavigate();
  return (
    <div className={styles.stack}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.heroTitle}>{greeting()}, {user.name}</h1>
          <p className={styles.heroSub}>Here is how your classes are getting on with their homework.</p>
        </div>
        <Button variant="contained" startIcon={<Plus size={18} />} onClick={() => navigate('/homework', { state: { create: true } })}>Create homework</Button>
      </div>

      <div className={`${cs.grid} ${cs.gridStats}`}>
        <StatCard label="Tasks created" value={data.tasksCreated} icon={<BookOpenCheck size={18} />} hint="Total homework you assigned" />
        <StatCard label="Pending" value={data.counts.pending} icon={<Clock size={18} />} tone="warning" hint="Student assignments not started" />
        <StatCard label="In progress" value={data.counts.in_progress} icon={<Loader size={18} />} tone="info" hint="Student assignments under way" />
        <StatCard label="Completed" value={data.counts.completed} icon={<CheckCircle2 size={18} />} tone="success" hint="Student assignments finished" />
        <StatCard label="Overdue" value={data.counts.overdue} icon={<AlertTriangle size={18} />} tone="error" hint="Past the due date, not finished" />
      </div>

      <Section title="Progress across all student assignments"><StatusBar counts={data.counts} /></Section>

      <div className={styles.two}>
        <Section title="Class and student progress" pad={false}>
          {data.students.length === 0 ? (
            <EmptyState icon={<BookOpenCheck size={24} />} title="No students yet" text="Students appear here once they are linked to your classes." />
          ) : (
            <div className={cs.scroll}>
              <Table size="small" aria-label="Student progress">
                <TableHead><TableRow><TableCell>Student</TableCell><TableCell>Class</TableCell><TableCell align="right">Assignments</TableCell><TableCell align="right">Completed</TableCell><TableCell align="right">Overdue</TableCell></TableRow></TableHead>
                <TableBody>
                  {data.students.map((s) => (
                    <TableRow key={s.id} hover>
                      <TableCell>{s.name}</TableCell><TableCell>{s.className}</TableCell>
                      <TableCell align="right">{s.assignments}</TableCell><TableCell align="right">{s.completed}</TableCell>
                      <TableCell align="right" sx={{ color: s.overdue ? 'error.main' : undefined, fontWeight: s.overdue ? 700 : 400 }}>{s.overdue}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Section>

        <div className={styles.stack}>
          <Section title="Upcoming deadlines" action={<Button size="small" onClick={() => navigate('/homework')}>All homework</Button>}>
            {data.upcoming.length === 0 ? <p className={cs.rowMeta}>No upcoming deadlines.</p> : (
              <ul className={cs.list}>
                {data.upcoming.map((t) => (
                  <li key={t.id} className={cs.row}>
                    <div className={cs.rowMain}><p className={cs.rowTitle}>{t.title}</p><span className={cs.rowMeta}>{t.subject} · {t.className ?? 'Selected students'} · {dueLabel(t.dueDate)}</span></div>
                    <span className={cs.rowMeta}>{t.done}/{t.total} done</span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
          <Section title="Recent messages from parents" action={<Button size="small" onClick={() => navigate('/messages')}>Open messages</Button>}>
            {data.recentMessages.length === 0 ? <p className={cs.rowMeta}>No messages received yet.</p> : (
              <div className={cs.list}>
                {data.recentMessages.map((m) => (
                  <div key={m.id} className={styles.msg}><p className={styles.msgFrom}>{m.from} · {timeAgo(m.sentAt)}</p><p className={styles.msgBody}>{m.body}</p></div>
                ))}
              </div>
            )}
          </Section>
        </div>
      </div>

      <Section title="Recent task activity">
        {data.recentActivity.length === 0 ? <p className={cs.rowMeta}>Completed steps will appear here.</p> : (
          <ul className={cs.list}>
            {data.recentActivity.map((a) => (
              <li key={a.id} className={cs.row}>
                <div className={cs.rowMain}><p className={cs.rowTitle}>{a.studentName} finished "{a.title}"</p><span className={cs.rowMeta}>{a.taskTitle}</span></div>
                <span className={cs.rowMeta}>{formatDateTime(a.completedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <HowItWorks role="teacher" />
    </div>
  );
}
