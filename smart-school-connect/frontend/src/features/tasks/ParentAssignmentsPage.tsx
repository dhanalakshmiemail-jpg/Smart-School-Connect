import { Button, LinearProgress } from '@mui/material';
import { ClipboardList, ListTree } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelectedChild } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { PageHeader, Section } from '../../components/common/PageHeader';
import { ListSkeleton } from '../../components/common/Skeletons';
import StatusChip from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { taskApi } from '../../services/endpoints';
import { dueLabel, percent } from '../../utils/format';
import FilterTabs, { type TaskFilter } from './FilterTabs';

export default function ParentAssignmentsPage() {
  const child = useSelectedChild();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => taskApi.list(child?.id), [child?.id]);
  const [filter, setFilter] = useState<TaskFilter>('all');

  const rows = useMemo(
    () => (data ?? []).map((t) => ({ task: t, row: t.progress.find((p) => p.student.id === child?.id) })).filter((x) => x.row && (filter === 'all' || x.row.status === filter)),
    [data, child?.id, filter]
  );

  if (!child) return <EmptyState icon={<ClipboardList size={24} />} title="No child linked" text="Ask the school office to link your child to this account." />;

  return (
    <>
      <PageHeader title="Teacher assignments" subtitle={`Homework assigned to ${child.name}. Open a task to break it into small steps and release them in batches.`} />
      <Section pad={false}>
        <div style={{ padding: '8px 16px 0' }}><FilterTabs value={filter} onChange={setFilter} /></div>
        <div style={{ padding: 16 }}>
          {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
            <EmptyState icon={<ClipboardList size={24} />} title={data?.length ? 'Nothing matches this filter' : 'No assignments yet'} text="New homework from teachers will appear here." />
          ) : (
            <ul className={cs.list}>
              {rows.map(({ task, row }) => (
                <li key={task.id} className={cs.row} style={{ flexWrap: 'wrap' }}>
                  <div className={cs.rowMain} style={{ flex: 1, minWidth: 220 }}>
                    <p className={cs.rowTitle}>{task.title}</p>
                    <span className={cs.rowMeta}>{task.subject} · {task.createdBy.name} · {dueLabel(task.dueDate)}</span>
                    <div style={{ marginTop: 8, maxWidth: 320 }}>
                      <LinearProgress variant="determinate" value={percent(row!.completedSteps, row!.totalSteps)} aria-label="Steps completed" sx={{ height: 8, borderRadius: 8 }} />
                      <span className={cs.rowMeta}>{row!.totalSteps === 0 ? 'No steps planned yet' : `${row!.completedSteps}/${row!.totalSteps} steps done · ${row!.releasedSteps} released`}</span>
                    </div>
                  </div>
                  <StatusChip status={row!.status} />
                  <Button variant={row!.totalSteps === 0 ? 'contained' : 'outlined'} startIcon={<ListTree size={16} />} onClick={() => navigate(`/planner/${task.id}`)}>
                    {row!.totalSteps === 0 ? 'Plan steps' : 'Open plan'}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>
    </>
  );
}
