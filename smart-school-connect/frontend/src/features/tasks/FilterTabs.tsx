import { Tab, Tabs } from '@mui/material';
import type { ProgressStatus } from '../../types';
import { FILTERS } from '../../utils/tasks';

export type TaskFilter = 'all' | ProgressStatus;

export default function FilterTabs({ value, onChange }: { value: TaskFilter; onChange: (v: TaskFilter) => void }) {
  return (
    <Tabs value={value} onChange={(_e, v) => onChange(v)} variant="scrollable" scrollButtons="auto" aria-label="Filter by status">
      {FILTERS.map((f) => <Tab key={f.value} value={f.value} label={f.label} />)}
    </Tabs>
  );
}
