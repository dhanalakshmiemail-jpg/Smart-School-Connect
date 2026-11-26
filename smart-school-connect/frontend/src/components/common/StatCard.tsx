import type { ReactNode } from 'react';
import styles from './common.module.css';

type Tone = 'primary' | 'success' | 'warning' | 'error' | 'info' | 'accent';
const tones: Record<Tone, { bg: string; fg: string }> = {
  primary: { bg: 'var(--c-primary-soft)', fg: 'var(--c-primary)' },
  success: { bg: 'var(--c-success-soft)', fg: 'var(--c-success)' },
  warning: { bg: 'var(--c-warning-soft)', fg: 'var(--c-warning)' },
  error: { bg: 'var(--c-error-soft)', fg: 'var(--c-error)' },
  info: { bg: 'var(--c-info-soft)', fg: 'var(--c-info)' },
  accent: { bg: 'var(--c-primary-soft)', fg: 'var(--c-accent)' },
};

export default function StatCard({ label, value, hint, icon, tone = 'primary' }: { label: string; value: ReactNode; hint?: string; icon: ReactNode; tone?: Tone }) {
  return (
    <div className={`${styles.card} ${styles.stat}`}>
      <div className={styles.statTop}>
        <span className={styles.statIcon} style={{ background: tones[tone].bg, color: tones[tone].fg }} aria-hidden>{icon}</span>
        {label}
      </div>
      <div className={styles.statValue}>{value}</div>
      {hint && <div className={styles.statHint}>{hint}</div>}
    </div>
  );
}
