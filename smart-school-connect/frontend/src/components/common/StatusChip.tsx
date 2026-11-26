import { Chip } from '@mui/material';
import { AlertTriangle, CheckCircle2, Circle, Loader } from 'lucide-react';
import type { ReactElement } from 'react';
import type { ProgressStatus, StepStatus } from '../../types';
import { statusLabel, stepStatusLabel } from '../../utils/format';

type AnyStatus = ProgressStatus | StepStatus;
const map: Record<AnyStatus, { color: 'default' | 'info' | 'success' | 'error'; icon: ReactElement; label: string }> = {
  pending: { color: 'default', icon: <Circle size={14} />, label: statusLabel.pending },
  todo: { color: 'default', icon: <Circle size={14} />, label: stepStatusLabel.todo },
  in_progress: { color: 'info', icon: <Loader size={14} />, label: statusLabel.in_progress },
  completed: { color: 'success', icon: <CheckCircle2 size={14} />, label: statusLabel.completed },
  overdue: { color: 'error', icon: <AlertTriangle size={14} />, label: statusLabel.overdue },
};

// Status is shown with an icon AND a word, never colour alone.
export default function StatusChip({ status, size = 'small' }: { status: AnyStatus; size?: 'small' | 'medium' }) {
  const m = map[status];
  return <Chip size={size} color={m.color} variant={m.color === 'default' ? 'outlined' : 'filled'} icon={m.icon} label={m.label} />;
}
