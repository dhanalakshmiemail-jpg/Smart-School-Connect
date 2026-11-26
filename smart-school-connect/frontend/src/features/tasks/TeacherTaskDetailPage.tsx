import { Accordion, AccordionDetails, AccordionSummary, Button, Chip } from '@mui/material';
import { ArrowLeft, ChevronDown, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ErrorState from '../../components/common/ErrorState';
import { PageHeader, Section } from '../../components/common/PageHeader';
import { PageSkeleton } from '../../components/common/Skeletons';
import StatusChip from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { errorMessage } from '../../services/api';
import { taskApi } from '../../services/endpoints';
import { dueLabel, formatDate, formatDateTime, formatDuration, stepStatusLabel } from '../../utils/format';
import { overallStatus, priorityColor } from '../../utils/tasks';
import TaskFormDialog from './TaskFormDialog';

export default function TeacherTaskDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: task, loading, error, reload } = useAsync(() => taskApi.get(id), [id]);
  const [editOpen, setEditOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!task && loading) return <PageSkeleton />;
  if (!task) return <ErrorState message={error ?? 'Task not found.'} onRetry={reload} />;

  const remove = async () => {
    setBusy(true);
    try {
      await taskApi.remove(task.id);
      toast('Homework deleted.');
      navigate('/homework', { replace: true });
    } catch (e) {
      toast(errorMessage(e), 'error');
      setBusy(false);
    }
  };

  return (
    <>
      <Button component={Link} to="/homework" startIcon={<ArrowLeft size={16} />} sx={{ mb: 1 }}>Back to homework</Button>
      <PageHeader title={task.title} subtitle={`${task.subject} · ${task.className ?? 'Selected students'} · ${dueLabel(task.dueDate)} (${formatDate(task.dueDate)})`}
        actions={<>
          <Button variant="outlined" startIcon={<Pencil size={16} />} onClick={() => setEditOpen(true)}>Edit</Button>
          <Button variant="outlined" color="error" startIcon={<Trash2 size={16} />} onClick={() => setConfirm(true)}>Delete</Button>
        </>} />

      <div style={{ display: 'grid', gap: 18 }}>
        <Section title="Details">
          <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
            <StatusChip status={overallStatus(task)} />
            <Chip size="small" label={`${task.priority} priority`} color={priorityColor[task.priority]} variant="outlined" />
          </div>
          <p style={{ margin: '0 0 8px' }}>{task.description || 'No description.'}</p>
          {task.instructions && <p style={{ margin: 0 }} className={cs.rowMeta}><strong>Instructions:</strong> {task.instructions}</p>}
        </Section>

        <Section title="Student progress">
          <div>
            {task.progress.map((p) => (
              <Accordion key={p.student.id} disableGutters variant="outlined" sx={{ mb: 1, borderRadius: '12px !important', '&::before': { display: 'none' } }}>
                <AccordionSummary expandIcon={<ChevronDown size={18} />}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', width: '100%' }}>
                    <strong style={{ minWidth: 130 }}>{p.student.name}</strong>
                    <StatusChip status={p.status} />
                    <span className={cs.rowMeta}>{p.totalSteps === 0 ? 'Parent has not planned steps yet' : `${p.completedSteps}/${p.totalSteps} steps done · ${p.releasedSteps} released`}</span>
                  </div>
                </AccordionSummary>
                <AccordionDetails>
                  {p.steps.length === 0 ? <p className={cs.rowMeta}>No steps yet.</p> : (
                    <ul className={cs.list}>
                      {p.steps.map((s) => (
                        <li key={s.id} className={cs.row}>
                          <div className={cs.rowMain}>
                            <p className={cs.rowTitle}>{s.title}</p>
                            <span className={cs.rowMeta}>
                              Batch {s.batch} · {s.releaseStatus === 'released' ? 'Released' : 'Not released'} · {stepStatusLabel[s.status]}
                              {s.completedAt && ` · Finished ${formatDateTime(s.completedAt)}`}
                              {s.actualDurationSeconds !== null && ` · Took ${formatDuration(s.actualDurationSeconds)}`}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </AccordionDetails>
              </Accordion>
            ))}
          </div>
        </Section>
      </div>

      <TaskFormDialog open={editOpen} task={task} onClose={() => setEditOpen(false)} onSaved={reload} />
      <ConfirmDialog open={confirm} busy={busy} title="Delete this homework?" text="All parent plans and student steps for it will be removed. This cannot be undone." onConfirm={remove} onClose={() => setConfirm(false)} />
    </>
  );
}
