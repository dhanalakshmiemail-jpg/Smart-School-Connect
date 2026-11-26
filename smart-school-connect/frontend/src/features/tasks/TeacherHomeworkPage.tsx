import { Button, Chip, IconButton, InputAdornment, TextField, Tooltip } from '@mui/material';
import { BookOpenCheck, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { PageHeader, Section } from '../../components/common/PageHeader';
import { ListSkeleton } from '../../components/common/Skeletons';
import StatusChip from '../../components/common/StatusChip';
import { useAsync } from '../../hooks/useAsync';
import { errorMessage } from '../../services/api';
import { taskApi } from '../../services/endpoints';
import type { Task } from '../../types';
import { dueLabel } from '../../utils/format';
import { overallStatus, priorityColor } from '../../utils/tasks';
import FilterTabs, { type TaskFilter } from './FilterTabs';
import TaskFormDialog from './TaskFormDialog';

export default function TeacherHomeworkPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => taskApi.list(), []);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [busy, setBusy] = useState(false);

  // "Create homework" on the overview opens the form straight away.
  useEffect(() => {
    if ((location.state as { create?: boolean } | null)?.create) {
      setEditing(null);
      setFormOpen(true);
      navigate('.', { replace: true, state: null });
    }
  }, [location.state, navigate]);

  const visible = useMemo(
    () => (data ?? []).filter((t) => (filter === 'all' || overallStatus(t) === filter) && `${t.title} ${t.subject}`.toLowerCase().includes(search.toLowerCase())),
    [data, filter, search]
  );

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await taskApi.remove(deleting.id);
      toast('Homework deleted.');
      setDeleting(null);
      reload();
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Homework" subtitle="Create homework for your classes and follow each student's progress."
        actions={<Button variant="contained" startIcon={<Plus size={18} />} onClick={() => { setEditing(null); setFormOpen(true); }}>Create homework</Button>} />

      <Section pad={false}>
        <div style={{ padding: '8px 16px 0', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
          <FilterTabs value={filter} onChange={setFilter} />
          <TextField size="small" placeholder="Search title or subject" value={search} onChange={(e) => setSearch(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment> }} inputProps={{ 'aria-label': 'Search homework' }} />
        </div>
        <div style={{ padding: 16 }}>
          {loading && !data ? <ListSkeleton /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : visible.length === 0 ? (
            <EmptyState icon={<BookOpenCheck size={24} />} title={data?.length ? 'No homework matches these filters' : 'No homework yet'}
              text={data?.length ? 'Try a different status or search.' : 'Create your first homework and the linked parents will be notified.'} />
          ) : (
            <ul className={cs.list}>
              {visible.map((t) => {
                const done = t.progress.filter((p) => p.status === 'completed').length;
                return (
                  <li key={t.id} className={cs.row} style={{ flexWrap: 'wrap' }}>
                    <div className={cs.rowMain} style={{ cursor: 'pointer', flex: 1, minWidth: 200 }} onClick={() => navigate(`/homework/${t.id}`)} role="link" tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && navigate(`/homework/${t.id}`)}>
                      <p className={cs.rowTitle}>{t.title}</p>
                      <span className={cs.rowMeta}>{t.subject} · {t.className ?? 'Selected students'} · {dueLabel(t.dueDate)} · {done}/{t.progress.length} students done</span>
                    </div>
                    <Chip size="small" label={t.priority} color={priorityColor[t.priority]} variant="outlined" />
                    <StatusChip status={overallStatus(t)} />
                    <Tooltip title="Edit"><IconButton aria-label={`Edit ${t.title}`} onClick={() => { setEditing(t); setFormOpen(true); }}><Pencil size={18} /></IconButton></Tooltip>
                    <Tooltip title="Delete"><IconButton aria-label={`Delete ${t.title}`} color="error" onClick={() => setDeleting(t)}><Trash2 size={18} /></IconButton></Tooltip>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Section>

      <TaskFormDialog open={formOpen} task={editing} onClose={() => setFormOpen(false)} onSaved={reload} />
      <ConfirmDialog open={Boolean(deleting)} title="Delete this homework?" busy={busy}
        text={`"${deleting?.title}" and every parent plan and student step linked to it will be removed. This cannot be undone.`}
        onConfirm={confirmDelete} onClose={() => setDeleting(null)} />
    </>
  );
}
