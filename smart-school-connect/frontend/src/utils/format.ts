import type { ProgressStatus, StepStatus } from '../types';

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysUntil = (iso: string) => Math.round((+startOfDay(new Date(iso)) - +startOfDay(new Date())) / 86_400_000);
export const isDueToday = (iso: string) => daysUntil(iso) === 0;

export function dueLabel(iso: string) {
  const diff = daysUntil(iso);
  if (diff < 0) return `Overdue by ${-diff} day${diff < -1 ? 's' : ''}`;
  if (diff === 0) return 'Due today';
  if (diff === 1) return 'Due tomorrow';
  const d = new Date(iso);
  if (diff < 7) return `Due ${d.toLocaleDateString(undefined, { weekday: 'long' })}`;
  return `Due ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
}

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export function timeAgo(iso: string) {
  const mins = Math.floor((Date.now() - +new Date(iso)) / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  const days = Math.floor(hrs / 24);
  return days === 1 ? 'Yesterday' : `${days} days ago`;
}

export function formatDuration(seconds: number) {
  if (seconds < 60) return 'under 1 min';
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export const statusLabel: Record<ProgressStatus, string> = {
  pending: 'Pending', in_progress: 'In progress', completed: 'Completed', overdue: 'Overdue',
};
export const stepStatusLabel: Record<StepStatus, string> = { todo: 'To do', in_progress: 'In progress', completed: 'Completed' };

export const toInputDate = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
// A due date means "by the end of that day" in the user's own time zone.
export const endOfDayIso = (value: string) => new Date(`${value}T23:59:00`).toISOString();

export const percent = (done: number, total: number) => (total > 0 ? Math.round((done / total) * 100) : 0);
export const initials = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
