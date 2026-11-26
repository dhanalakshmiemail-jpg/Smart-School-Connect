import { Alert, Button, Chip, IconButton, MenuItem, TextField, Tooltip } from '@mui/material';
import { ArrowLeft, Plus, Save, Send, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelectedChild, useToast } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { PageHeader, Section } from '../../components/common/PageHeader';
import { PageSkeleton } from '../../components/common/Skeletons';
import StatusChip from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { errorMessage } from '../../services/api';
import { taskApi } from '../../services/endpoints';
import type { Step, StepStatus } from '../../types';
import { dueLabel, formatDate } from '../../utils/format';

interface Draft {
  key: string; id?: string; title: string; note: string; mins: string; batch: number;
  locked: boolean; releaseStatus: 'draft' | 'released'; status: StepStatus;
}

const toDraft = (s: Step): Draft => ({
  key: s.id, id: s.id, title: s.title, note: s.note, mins: s.expectedDurationMins ? String(s.expectedDurationMins) : '',
  batch: s.batch, locked: s.releaseStatus === 'released', releaseStatus: s.releaseStatus, status: s.status,
});
let counter = 0;
const newDraft = (title = '', batch = 1): Draft => ({ key: `new-${++counter}`, title, note: '', mins: '', batch, locked: false, releaseStatus: 'draft', status: 'todo' });

export default function PlannerPage() {
  const { taskId = '' } = useParams();
  const child = useSelectedChild();
  const toast = useToast();
  const { data: task, loading, error, reload } = useAsync(() => taskApi.get(taskId, child?.id), [taskId, child?.id]);
  const [steps, setSteps] = useState<Draft[]>([]);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<Record<string, string>>({});

  const row = task?.progress.find((p) => p.student.id === child?.id);

  useEffect(() => {
    if (row) {
      setSteps(row.steps.map(toDraft));
      setDirty(false);
      setProblems({});
    }
  }, [task, row?.student.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const releasable = useMemo(() => {
    const map = new Map<number, number>();
    steps.filter((s) => s.releaseStatus === 'draft' && s.id).forEach((s) => map.set(s.batch, (map.get(s.batch) ?? 0) + 1));
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [steps]);

  if (!child) return <EmptyState icon={<Send size={24} />} title="No child linked" />;
  if (!task && loading) return <PageSkeleton />;
  if (!task || !row) return <ErrorState message={error ?? 'This task is not assigned to the selected child.'} onRetry={reload} />;

  const edit = (key: string, patch: Partial<Draft>) => {
    setSteps((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));
    setDirty(true);
  };

  const validate = () => {
    const out: Record<string, string> = {};
    steps.forEach((s) => {
      if (s.title.trim().length < 2) out[s.key] = 'Give this step a title.';
      else if (s.mins && (!/^\d+$/.test(s.mins) || +s.mins < 1 || +s.mins > 600)) out[s.key] = 'Minutes must be a whole number from 1 to 600.';
    });
    setProblems(out);
    return Object.keys(out).length === 0;
  };

  const save = async () => {
    if (steps.length === 0) { toast('Add at least one step first.', 'error'); return; }
    if (!validate()) return;
    setBusy(true);
    try {
      const saved = await taskApi.savePlan(task.id, child.id, steps.map((s) => ({
        id: s.id, title: s.title.trim(), note: s.note.trim(), batch: s.batch, expectedDurationMins: s.mins ? Number(s.mins) : null,
      })));
      setSteps(saved.map(toDraft));
      setDirty(false);
      toast('Plan saved.');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  const release = async (batch: number) => {
    setBusy(true);
    try {
      const res = await taskApi.release(task.id, child.id, batch);
      setSteps(res.steps.map(toDraft));
      toast(`Batch ${batch} released to ${child.name}.`);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button component={Link} to="/assignments" startIcon={<ArrowLeft size={16} />} sx={{ mb: 1 }}>Back to assignments</Button>
      <PageHeader title={`Plan: ${task.title}`} subtitle={`${task.subject} for ${child.name} · ${dueLabel(task.dueDate)} (${formatDate(task.dueDate)})`} actions={<StatusChip status={row.status} size="medium" />} />

      <div style={{ display: 'grid', gap: 18 }}>
        <Section title="What the teacher asked">
          <p style={{ margin: '0 0 6px' }}>{task.description || 'No description.'}</p>
          {task.instructions && <p className={cs.rowMeta} style={{ margin: 0 }}><strong>Instructions:</strong> {task.instructions}</p>}
          <p className={cs.rowMeta} style={{ margin: '8px 0 0' }}>Assigned by {task.createdBy.name}. You cannot change the teacher's task, only plan the steps.</p>
        </Section>

        <Section title="Steps" action={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {steps.length === 0 && <Button size="small" onClick={() => { setSteps([newDraft(task.title)]); setDirty(true); }}>Use task as one step</Button>}
            <Button size="small" variant="outlined" startIcon={<Plus size={16} />} onClick={() => { setSteps((l) => [...l, newDraft('', l.at(-1)?.batch ?? 1)]); setDirty(true); }}>Add step</Button>
          </div>}>
          {steps.length === 0 ? (
            <EmptyState icon={<Plus size={24} />} title="No steps yet" text="Break the homework into small steps your child can finish one at a time. Group steps into batches to release them gradually." />
          ) : (
            <div style={{ display: 'grid', gap: 12 }}>
              {steps.map((s, i) => (
                <div key={s.key} className={cs.row} style={{ alignItems: 'flex-start', flexWrap: 'wrap', background: s.locked ? 'var(--c-surface-2)' : undefined }}>
                  <span style={{ fontWeight: 700, minWidth: 22, paddingTop: 14 }}>{i + 1}.</span>
                  <div style={{ flex: 1, minWidth: 220, display: 'grid', gap: 10 }}>
                    <TextField size="small" label="Step title" value={s.title} disabled={s.locked} onChange={(e) => edit(s.key, { title: e.target.value })}
                      error={Boolean(problems[s.key])} helperText={problems[s.key]} inputProps={{ maxLength: 120 }} />
                    <TextField size="small" label="Short note for your child (optional)" value={s.note} disabled={s.locked} onChange={(e) => edit(s.key, { note: e.target.value })} inputProps={{ maxLength: 400 }} />
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <TextField size="small" label="Expected minutes" value={s.mins} disabled={s.locked} onChange={(e) => edit(s.key, { mins: e.target.value })} sx={{ width: 160 }} inputProps={{ inputMode: 'numeric' }} />
                      <TextField size="small" select label="Batch" value={s.batch} disabled={s.locked} onChange={(e) => edit(s.key, { batch: Number(e.target.value) })} sx={{ width: 110 }}>
                        {[1, 2, 3, 4, 5].map((b) => <MenuItem key={b} value={b}>Batch {b}</MenuItem>)}
                      </TextField>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                    {s.releaseStatus === 'released' ? <><Chip size="small" color="primary" label="Released" /><StatusChip status={s.status} /></> : <Chip size="small" variant="outlined" label="Not released" />}
                    {!s.locked && (
                      <Tooltip title="Remove step"><IconButton aria-label={`Remove step ${i + 1}`} color="error" onClick={() => { setSteps((l) => l.filter((x) => x.key !== s.key)); setDirty(true); }}><Trash2 size={18} /></IconButton></Tooltip>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
            <Button variant="contained" startIcon={<Save size={16} />} onClick={save} disabled={busy || !dirty}>{busy ? 'Working...' : 'Save plan'}</Button>
            {dirty && <span className={cs.rowMeta} style={{ alignSelf: 'center' }}>You have unsaved changes.</span>}
          </div>
        </Section>

        <Section title="Release to student">
          <p className={cs.rowMeta} style={{ marginTop: 0 }}>{child.name} only sees steps after you release their batch. Save your plan first.</p>
          {dirty && <Alert severity="info" sx={{ mb: 2 }}>Save your plan before releasing a batch.</Alert>}
          {releasable.length === 0 ? <p className={cs.rowMeta}>No saved, unreleased steps right now.</p> : (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {releasable.map(([batch, count]) => (
                <Button key={batch} variant="contained" color="secondary" startIcon={<Send size={16} />} disabled={busy || dirty} onClick={() => release(batch)}>
                  Release batch {batch} ({count} step{count > 1 ? 's' : ''})
                </Button>
              ))}
            </div>
          )}
        </Section>
      </div>
    </>
  );
}
