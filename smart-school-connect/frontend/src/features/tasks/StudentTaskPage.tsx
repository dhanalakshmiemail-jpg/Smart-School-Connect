import { Alert, Button } from '@mui/material';
import { ArrowLeft, CheckCircle2, Play, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useToast } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import ErrorState from '../../components/common/ErrorState';
import { PageHeader, Section } from '../../components/common/PageHeader';
import { PageSkeleton } from '../../components/common/Skeletons';
import StatusChip from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { errorMessage } from '../../services/api';
import { taskApi } from '../../services/endpoints';
import { dueLabel, formatDate, formatDateTime, formatDuration } from '../../utils/format';

export default function StudentTaskPage() {
  const { id = '' } = useParams();
  const toast = useToast();
  const { data: task, loading, error, reload } = useAsync(() => taskApi.get(id), [id]);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!task && loading) return <PageSkeleton />;
  const row = task?.progress[0];
  if (!task || !row) return <ErrorState message={error ?? 'This task is not available.'} onRetry={reload} />;

  const act = async (stepId: string, kind: 'start' | 'complete') => {
    setBusyId(stepId);
    try {
      await (kind === 'start' ? taskApi.startStep(stepId) : taskApi.completeStep(stepId));
      toast(kind === 'start' ? 'Timer started. Good luck!' : 'Step completed. Well done!');
      reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
      reload();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <Button component={Link} to="/todo" startIcon={<ArrowLeft size={16} />} sx={{ mb: 1 }}>Back to my homework</Button>
      <PageHeader title={task.title} subtitle={`${task.subject} · from ${task.createdBy.name} · ${dueLabel(task.dueDate)} (${formatDate(task.dueDate)})`}
        actions={<><StatusChip status={row.status} size="medium" /><Button component={Link} to={`/ai?taskId=${task.id}`} variant="outlined" startIcon={<Sparkles size={16} />}>Ask study helper</Button></>} />

      <div style={{ display: 'grid', gap: 18 }}>
        <Section title="Instructions">
          <p style={{ margin: '0 0 8px' }}>{task.description || 'No description.'}</p>
          {task.instructions ? <p style={{ margin: 0 }}><strong>What to do:</strong> {task.instructions}</p> : null}
        </Section>

        <Section title={`Your steps (${row.completedSteps} of ${row.totalSteps} done)`}>
          {row.steps.length === 0 ? <Alert severity="info">No steps are released yet.</Alert> : (
            <ul className={cs.list}>
              {row.steps.map((s) => (
                <li key={s.id} className={cs.row} style={{ flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  <div className={cs.rowMain} style={{ flex: 1, minWidth: 200 }}>
                    <p className={cs.rowTitle}>{s.title}</p>
                    {s.note && <span className={cs.rowMeta} style={{ display: 'block' }}>{s.note}</span>}
                    <span className={cs.rowMeta}>
                      {s.expectedDurationMins ? `About ${s.expectedDurationMins} min` : 'No time estimate'}
                      {s.startedAt && ` · Started ${formatDateTime(s.startedAt)}`}
                      {s.completedAt && ` · Finished ${formatDateTime(s.completedAt)}`}
                      {s.completedAt && (s.actualDurationSeconds !== null ? ` · Took ${formatDuration(s.actualDurationSeconds)}` : ' · Time not recorded')}
                    </span>
                  </div>
                  <StatusChip status={s.status} />
                  {s.status === 'todo' && <Button variant="outlined" startIcon={<Play size={16} />} disabled={busyId === s.id} onClick={() => act(s.id, 'start')}>Start</Button>}
                  {s.status !== 'completed' && <Button variant="contained" startIcon={<CheckCircle2 size={16} />} disabled={busyId === s.id} onClick={() => act(s.id, 'complete')}>Mark complete</Button>}
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
