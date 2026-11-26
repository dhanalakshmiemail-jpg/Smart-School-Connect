import { Button } from '@mui/material';
import { BookOpenCheck, Layers, ListChecks, LineChart } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { toggleGuide } from '../../app/uiSlice';
import { Section } from '../../components/common/PageHeader';
import type { Role } from '../../types';
import styles from './dashboard.module.css';

const steps = [
  { icon: <BookOpenCheck size={18} />, title: 'Teacher assigns', text: 'Creates homework for a class or specific students.' },
  { icon: <Layers size={18} />, title: 'Parent plans', text: 'Breaks it into small steps and releases them in batches.' },
  { icon: <ListChecks size={18} />, title: 'Student completes', text: 'Sees only released steps and marks them done.' },
  { icon: <LineChart size={18} />, title: 'Progress updates', text: 'Teacher and parent see real progress straight away.' },
];

const roleNote: Record<Role, string> = {
  teacher: 'You assign work and message linked parents. AI can polish a draft, but nothing is sent until you press Send.',
  parent: 'You only see your own children. Plan their homework into batches, then release a batch when they are ready.',
  student: 'You only see the steps your parent has released for you. Finish them one at a time.',
};

export default function HowItWorks({ role }: { role: Role }) {
  const open = useAppSelector((s) => s.ui.guideOpen);
  const dispatch = useAppDispatch();
  return (
    <Section title="How Smart School Connect works" action={<Button size="small" onClick={() => dispatch(toggleGuide())} aria-expanded={open}>{open ? 'Hide' : 'Show'}</Button>}>
      {open ? (
        <div className={styles.guide}>
          <ol className={styles.steps}>
            {steps.map((s) => (
              <li key={s.title} className={styles.step}>
                <div className={styles.stepIcon} aria-hidden>{s.icon}</div>
                <p className={styles.stepTitle}>{s.title}</p>
                <p className={styles.stepText}>{s.text}</p>
              </li>
            ))}
          </ol>
          <p className={styles.stepText}>{roleNote[role]}</p>
        </div>
      ) : (
        <p className={styles.stepText}>Teacher assigns, parent plans, student completes, progress updates.</p>
      )}
    </Section>
  );
}
