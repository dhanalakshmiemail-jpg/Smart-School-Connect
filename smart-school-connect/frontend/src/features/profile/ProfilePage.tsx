import { yupResolver } from '@hookform/resolvers/yup';
import { Alert, Button, Chip, TextField } from '@mui/material';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import { useAppDispatch, useCurrentUser, useToast } from '../../app/hooks';
import cs from '../../components/common/common.module.css';
import { PageHeader, Section } from '../../components/common/PageHeader';
import { roleLabel } from '../../components/layout/navConfig';
import { ApiClientError, errorMessage } from '../../services/api';
import { authApi } from '../../services/endpoints';
import { setUser } from '../auth/authSlice';

const nameSchema = yup.object({ name: yup.string().trim().min(2, 'Name is too short.').max(80).required('Enter your name.') });
const pwSchema = yup.object({
  currentPassword: yup.string().required('Enter your current password.'),
  newPassword: yup.string().min(8, 'Use at least 8 characters.').max(100).required('Enter a new password.'),
  confirm: yup.string().oneOf([yup.ref('newPassword')], 'Passwords do not match.').required('Repeat the new password.'),
});

export default function ProfilePage() {
  const user = useCurrentUser();
  const dispatch = useAppDispatch();
  const toast = useToast();
  const [pwError, setPwError] = useState<string | null>(null);

  const nameForm = useForm<{ name: string }>({ resolver: yupResolver(nameSchema), defaultValues: { name: user.name } });
  const pwForm = useForm<{ currentPassword: string; newPassword: string; confirm: string }>({ resolver: yupResolver(pwSchema), defaultValues: { currentPassword: '', newPassword: '', confirm: '' } });

  return (
    <>
      <PageHeader title="Profile" subtitle="Your account details." />
      <div className={`${cs.grid} ${cs.gridTwo}`}>
        <Section title="Account">
          <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
            <Chip color="primary" label={roleLabel[user.role]} />
            {user.className && <Chip variant="outlined" label={user.className} />}
            {user.studentCode && <Chip variant="outlined" label={`Student code ${user.studentCode}`} />}
          </div>
          <p className={cs.rowMeta} style={{ marginTop: 0 }}>Email: {user.email}</p>
          {user.children && <p className={cs.rowMeta}>Linked children: {user.children.map((c) => `${c.name}${c.className ? ` (${c.className})` : ''}`).join(', ') || 'none'}</p>}
          {user.classes && <p className={cs.rowMeta}>Classes: {user.classes.map((c) => c.name).join(', ') || 'none'}</p>}
          <form noValidate style={{ display: 'grid', gap: 12, marginTop: 16 }} onSubmit={nameForm.handleSubmit(async (v) => {
            try {
              const res = await authApi.updateProfile(v.name);
              dispatch(setUser(res.user));
              toast('Name updated.');
            } catch (e) { toast(errorMessage(e), 'error'); }
          })}>
            <TextField label="Display name" {...nameForm.register('name')} error={Boolean(nameForm.formState.errors.name)} helperText={nameForm.formState.errors.name?.message} />
            <div><Button type="submit" variant="contained" disabled={nameForm.formState.isSubmitting}>Save name</Button></div>
          </form>
        </Section>

        <Section title="Change password">
          {pwError && <Alert severity="error" sx={{ mb: 2 }}>{pwError}</Alert>}
          <form noValidate style={{ display: 'grid', gap: 12 }} onSubmit={pwForm.handleSubmit(async (v) => {
            setPwError(null);
            try {
              await authApi.changePassword(v.currentPassword, v.newPassword);
              toast('Password changed. Other devices were signed out.');
              pwForm.reset();
            } catch (e) { setPwError(e instanceof ApiClientError ? e.message : errorMessage(e)); }
          })}>
            <TextField label="Current password" type="password" autoComplete="current-password" {...pwForm.register('currentPassword')} error={Boolean(pwForm.formState.errors.currentPassword)} helperText={pwForm.formState.errors.currentPassword?.message} />
            <TextField label="New password" type="password" autoComplete="new-password" {...pwForm.register('newPassword')} error={Boolean(pwForm.formState.errors.newPassword)} helperText={pwForm.formState.errors.newPassword?.message} />
            <TextField label="Repeat new password" type="password" autoComplete="new-password" {...pwForm.register('confirm')} error={Boolean(pwForm.formState.errors.confirm)} helperText={pwForm.formState.errors.confirm?.message} />
            <div><Button type="submit" variant="contained" disabled={pwForm.formState.isSubmitting}>Change password</Button></div>
          </form>
        </Section>
      </div>
    </>
  );
}
