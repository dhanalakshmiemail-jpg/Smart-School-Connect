import type { ProgressStatus, Task } from '../types';

// One status for a whole task (teacher view): worst case first.
export function overallStatus(task: Task): ProgressStatus {
  const rows = task.progress;
  if (rows.length === 0) return 'pending';
  if (rows.some((r) => r.status === 'overdue')) return 'overdue';
  if (rows.every((r) => r.status === 'completed')) return 'completed';
  if (rows.some((r) => r.status === 'in_progress' || r.status === 'completed')) return 'in_progress';
  return 'pending';
}

export const FILTERS: { value: 'all' | ProgressStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'overdue', label: 'Overdue' },
];

export const priorityColor = { low: 'default', medium: 'warning', high: 'error' } as const;
