import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Button, CircularProgress, IconButton, Tab, Tabs, TextField } from '@mui/material';
import { GraduationCap, Moon, Sun, Users, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import * as yup from 'yup';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { toggleMode } from '../../app/uiSlice';
import Logo from '../../components/common/Logo';
import { clearNotice, loginWithPassword, loginWithPin } from './authSlice';
import styles from './LoginPage.module.css';
import WorkflowArt from './WorkflowArt';

const passwordSchema = yup.object({
  email: yup.string().trim().email('Enter a valid email address.').required('Enter your email address.'),
  password: yup.string().required('Enter your password.'),
});
const pinSchema = yup.object({
  studentCode: yup.string().trim().min(3, 'Enter your student code.').required('Enter your student code.'),
  pin: yup.string().matches(/^\d{4,6}$/, 'PIN must be 4 to 6 digits.').required('Enter your PIN.'),
});

// Public demo-only accounts created by `npm run seed` in the backend.
const DEMO = [
  { label: 'Teacher', email: 'teacher@smartschool.demo', icon: <GraduationCap size={16} /> },
  { label: 'Parent', email: 'parent@smartschool.demo', icon: <Users size={16} /> },
  { label: 'Student', email: 'student@smartschool.demo', icon: <UserRound size={16} /> },
];
const DEMO_PASSWORD = 'Demo@1234';
const showDemo = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS === 'true';

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, notice } = useAppSelector((s) => s.auth);
  const mode = useAppSelector((s) => s.ui.mode);
  const [tab, setTab] = useState<'email' | 'pin'>('email');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const emailForm = useForm<{ email: string; password: string }>({ resolver: yupResolver(passwordSchema), defaultValues: { email: '', password: '' } });
  const pinForm = useForm<{ studentCode: string; pin: string }>({ resolver: yupResolver(pinSchema), defaultValues: { studentCode: '', pin: '' } });

  if (user) return <Navigate to={(location.state as { from?: string } | null)?.from ?? '/'} replace />;

  const run = async (action: Promise<{ meta: { requestStatus: string }; payload?: unknown }>) => {
    setBusy(true);
    setError(null);
    dispatch(clearNotice());
    const result = await action;
    setBusy(false);
    if (result.meta.requestStatus === 'rejected') setError(String(result.payload ?? 'Could not sign in.'));
    else navigate('/', { replace: true });
  };

  return (
    <div className={styles.page}>
      <aside className={styles.brand}>
        <div className={styles.brandLogo}><Logo tagline size={40} /></div>
        <h2 className={styles.headline}>Homework and school messages in one calm place.</h2>
        <p className={styles.lead}>Teachers assign work, parents turn it into small steps, and students finish them at their own pace. Everyone sees the progress that is relevant to them.</p>
        <ul className={styles.points}>
          <li>Role-based access: you only see your own records.</li>
          <li>AI drafts help with wording, but a teacher always reviews before sending.</li>
        </ul>
        <WorkflowArt className={styles.art} />
      </aside>

      <main className={styles.formSide} style={{ position: 'relative' }}>
        <IconButton className={styles.themeBtn} aria-label="Toggle theme" onClick={() => dispatch(toggleMode())}>
          {mode === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </IconButton>
        <div className={styles.card}>
          <div className={styles.mobileLogo}><Logo size={34} /></div>
          <h1 className={styles.title}>Welcome back</h1>
          <p className={styles.sub}>Sign in to your school account.</p>

          {notice && <Alert severity="warning" sx={{ mb: 2 }}>{notice}</Alert>}
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <Tabs value={tab} onChange={(_e, v) => { setTab(v); setError(null); }} variant="fullWidth" aria-label="Sign-in method">
            <Tab value="email" label="Email and password" />
            <Tab value="pin" label="Student PIN" />
          </Tabs>

          {tab === 'email' ? (
            <form className={styles.form} noValidate onSubmit={emailForm.handleSubmit((v) => run(dispatch(loginWithPassword(v)) as never))}>
              <TextField label="Email address" type="email" autoComplete="username" autoFocus
                {...emailForm.register('email')} error={Boolean(emailForm.formState.errors.email)} helperText={emailForm.formState.errors.email?.message} />
              <TextField label="Password" type="password" autoComplete="current-password"
                {...emailForm.register('password')} error={Boolean(emailForm.formState.errors.password)} helperText={emailForm.formState.errors.password?.message} />
              <Button type="submit" variant="contained" size="large" disabled={busy}>{busy ? <CircularProgress size={22} /> : 'Sign in'}</Button>
            </form>
          ) : (
            <form className={styles.form} noValidate onSubmit={pinForm.handleSubmit((v) => run(dispatch(loginWithPin(v)) as never))}>
              <TextField label="Student code" placeholder="STU-1001" autoComplete="username"
                {...pinForm.register('studentCode')} error={Boolean(pinForm.formState.errors.studentCode)} helperText={pinForm.formState.errors.studentCode?.message} />
              <TextField label="PIN" type="password" inputProps={{ inputMode: 'numeric', maxLength: 6 }} autoComplete="current-password"
                {...pinForm.register('pin')} error={Boolean(pinForm.formState.errors.pin)} helperText={pinForm.formState.errors.pin?.message ?? 'Your teacher or parent gave you a 4 to 6 digit PIN.'} />
              <Button type="submit" variant="contained" size="large" disabled={busy}>{busy ? <CircularProgress size={22} /> : 'Sign in with PIN'}</Button>
            </form>
          )}

          {showDemo && (
            <div className={styles.demo}>
              <p className={styles.demoTitle}>Demo accounts</p>
              <p className={styles.demoText}>For presentations only. Created by the seed script with sample data.</p>
              <div className={styles.demoRow}>
                {DEMO.map((d) => (
                  <Button key={d.label} size="small" variant="outlined" startIcon={d.icon} disabled={busy}
                    onClick={() => run(dispatch(loginWithPassword({ email: d.email, password: DEMO_PASSWORD })) as never)}>
                    {d.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
