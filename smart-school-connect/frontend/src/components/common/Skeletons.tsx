import { Skeleton } from '@mui/material';
import styles from './common.module.css';

// Placeholders shown while real data loads, so the first screen never looks blank.
export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className={`${styles.grid} ${styles.gridStats}`} aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => <Skeleton key={i} variant="rounded" height={104} />)}
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className={styles.list} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} variant="rounded" height={68} />)}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div style={{ display: 'grid', gap: 20 }} aria-busy="true" aria-label="Loading page">
      <Skeleton variant="text" width="40%" height={42} />
      <StatsSkeleton />
      <ListSkeleton />
    </div>
  );
}
