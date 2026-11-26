import type { Counts } from '../../types';
import styles from './common.module.css';

const parts: { key: keyof Counts; label: string; color: string }[] = [
  { key: 'completed', label: 'Completed', color: 'var(--c-success)' },
  { key: 'in_progress', label: 'In progress', color: 'var(--c-info)' },
  { key: 'pending', label: 'Pending', color: 'var(--c-muted)' },
  { key: 'overdue', label: 'Overdue', color: 'var(--c-error)' },
];

// Stacked bar built only from real counts. If there is no data it renders nothing misleading.
export default function StatusBar({ counts }: { counts: Counts }) {
  const total = counts.pending + counts.in_progress + counts.completed + counts.overdue;
  if (!total) return <p className={styles.rowMeta}>Nothing to chart yet.</p>;
  return (
    <div>
      <div className={styles.bar} role="img" aria-label={parts.map((p) => `${counts[p.key]} ${p.label}`).join(', ')}>
        {parts.map((p) => counts[p.key] > 0 && <div key={p.key} style={{ width: `${(counts[p.key] / total) * 100}%`, background: p.color }} />)}
      </div>
      <div className={styles.legend}>
        {parts.map((p) => (
          <span key={p.key}><i className={styles.dot} style={{ background: p.color }} />{p.label} {counts[p.key]}</span>
        ))}
      </div>
    </div>
  );
}
