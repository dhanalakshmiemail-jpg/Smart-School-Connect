import { LinearProgress } from '@mui/material';
import { ListChecks } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

export default function StudentTodoPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => taskApi.list(), []);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const rows = useMemo(
    () => (data ?? []).map((t) => ({ t, r: t.progress[0] })).filter((x) => x.r && (filter === 'all' || x.r.status === filter)),
    [data, filter]
  );
  return (
    <>
      <PageHeader title="My homework" subtitle="Your released steps. Open a task to read the instructions and tick steps off." />
      <Section pad={false}>
        <div style={{ padding: '8px 16px 0' }}><FilterTabs value={filter} onChange={setFilter} /></div>
        <div style={{ padding: 16 }}>
          {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : rows.length === 0 ? (
            <EmptyState icon={<ListChecks size={24} />} title={data?.length ? 'Nothing matches this filter' : 'No homework released yet'} text={data?.length ? undefined : 'When a parent releases steps for you, they show up here.'} />
          ) : (
            <ul className={cs.list}>
              {rows.map(({ t, r }) => (
                <li key={t.id} className={cs.row} style={{ flexWrap: 'wrap', cursor: 'pointer' }} onClick={() => navigate(`/todo/${t.id}`)} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate(`/todo/${t.id}`)}>
                  <div className={cs.rowMain} style={{ flex: 1, minWidth: 200 }}>
                    <p className={cs.rowTitle}>{t.title}</p>
                    <span className={cs.rowMeta}>{t.subject} · {dueLabel(t.dueDate)} · {r!.completedSteps}/{r!.totalSteps} steps</span>
                    <div style={{ marginTop: 8, maxWidth: 280 }}><LinearProgress variant="determinate" value={percent(r!.completedSteps, r!.totalSteps)} aria-label="Progress" sx={{ height: 8, borderRadius: 8 }} /></div>
                  </div>
                  <StatusChip status={r!.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>
    </>
  );
}
