import { LinearProgress, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSelectedChild } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { PageHeader, Section } from '../../components/common/PageHeader';
import { ListSkeleton } from '../../components/common/Skeletons';
import StatusChip from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { taskApi } from '../../services/endpoints';
import { dueLabel, formatDateTime, formatDuration, percent } from '../../utils/format';

export default function ParentProgressPage() {
  const child = useSelectedChild();
  const { data, loading, error, reload } = useAsync(() => taskApi.list(child?.id), [child?.id]);
  if (!child) return <EmptyState icon={<TrendingUp size={24} />} title="No child linked" />;

  const items = (data ?? []).map((t) => ({ t, r: t.progress.find((p) => p.student.id === child.id) })).filter((x) => x.r);

  return (
    <>
      <PageHeader title="Released tasks and progress" subtitle={`What ${child.name} has been given, what is finished, and how long steps took when times were recorded.`} />
      {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : items.length === 0 ? (
        <EmptyState icon={<TrendingUp size={24} />} title="No homework yet" text="Progress appears once a teacher assigns homework." />
      ) : (
        <div style={{ display: 'grid', gap: 18 }}>
          {items.map(({ t, r }) => (
            <Section key={t.id} pad={false}>
              <div style={{ padding: '16px 20px', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ minWidth: 220 }}>
                  <h2 className={cs.sectionTitle}>{t.title}</h2>
                  <span className={cs.rowMeta}>{t.subject} · {dueLabel(t.dueDate)} · {r!.releasedSteps} of {r!.totalSteps} steps released</span>
                </div>
                <StatusChip status={r!.status} />
              </div>
              <div style={{ padding: '0 20px 14px' }}>
                <LinearProgress variant="determinate" value={percent(r!.completedSteps, r!.totalSteps)} aria-label="Completed steps" sx={{ height: 8, borderRadius: 8 }} />
              </div>
              {r!.steps.length === 0 ? (
                <p className={cs.rowMeta} style={{ padding: '0 20px 16px', margin: 0 }}>No steps planned yet. <Link to={`/planner/${t.id}`}>Plan this task</Link>.</p>
              ) : (
                <div className={cs.scroll}>
                  <Table size="small" aria-label={`Steps for ${t.title}`}>
                    <TableHead><TableRow><TableCell>Step</TableCell><TableCell>Batch</TableCell><TableCell>Released</TableCell><TableCell>Status</TableCell><TableCell>Started</TableCell><TableCell>Finished</TableCell><TableCell>Time taken</TableCell></TableRow></TableHead>
                    <TableBody>
                      {r!.steps.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell>{s.title}</TableCell><TableCell>{s.batch}</TableCell>
                          <TableCell>{s.releasedAt ? formatDateTime(s.releasedAt) : 'Not yet'}</TableCell>
                          <TableCell><StatusChip status={s.status} /></TableCell>
                          <TableCell>{s.startedAt ? formatDateTime(s.startedAt) : '-'}</TableCell>
                          <TableCell>{s.completedAt ? formatDateTime(s.completedAt) : '-'}</TableCell>
                          <TableCell>{s.actualDurationSeconds !== null ? formatDuration(s.actualDurationSeconds) : s.status === 'completed' ? 'Not recorded' : '-'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </Section>
          ))}
        </div>
      )}
    </>
  );
}
