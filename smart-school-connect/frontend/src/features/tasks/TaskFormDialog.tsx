import { yupResolver } from '@hookform/resolvers/yup';
import {
  Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, FormControlLabel, FormHelperText,
  InputLabel, ListItemText, MenuItem, Radio, RadioGroup, Select, TextField,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import * as yup from 'yup';
import { useToast } from '../../app/hooks';
import { useAsync } from '../../hooks/useAsync';
import { ApiClientError, errorMessage } from '../../services/api';
import { classApi, taskApi } from '../../services/endpoints';
import type { Priority, Task } from '../../types';
import { endOfDayIso, toInputDate } from '../../utils/format';

interface FormValues {
  title: string; subject: string; description: string; instructions: string; dueDate: string;
  priority: Priority; target: 'class' | 'students'; classId: string; studentIds: string[];
}

const schema = yup.object({
  title: yup.string().trim().min(3, 'Title needs at least 3 characters.').max(120).required('Add a title.'),
  subject: yup.string().trim().min(2, 'Add a subject.').max(40).required('Add a subject.'),
  description: yup.string().trim().max(2000).default(''),
  instructions: yup.string().trim().max(2000).default(''),
  dueDate: yup.string().required('Choose a due date.'),
  priority: yup.mixed<Priority>().oneOf(['low', 'medium', 'high']).required(),
  target: yup.mixed<'class' | 'students'>().oneOf(['class', 'students']).required(),
  classId: yup.string().default('').when('target', { is: 'class', then: (s) => s.required('Choose a class.') }),
  studentIds: yup.array(yup.string().required()).default([]).when('target', { is: 'students', then: (s) => s.min(1, 'Choose at least one student.') }),
});

interface Props { open: boolean; task?: Task | null; onClose: () => void; onSaved: () => void }

export default function TaskFormDialog({ open, task, onClose, onSaved }: Props) {
  const toast = useToast();
  const editing = Boolean(task);
  const classes = useAsync(() => classApi.list(), []);
  const [serverError, setServerError] = useState<string | null>(null);

  const { register, control, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: yupResolver(schema) as never,
    defaultValues: { title: '', subject: '', description: '', instructions: '', dueDate: '', priority: 'medium', target: 'class', classId: '', studentIds: [] },
  });
  const target = watch('target');
  const classId = watch('classId');

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    reset(
      task
        ? { title: task.title, subject: task.subject, description: task.description, instructions: task.instructions, dueDate: toInputDate(task.dueDate), priority: task.priority, target: 'class', classId: task.classId ?? '', studentIds: [] }
        : { title: '', subject: '', description: '', instructions: '', dueDate: '', priority: 'medium', target: 'class', classId: classes.data?.[0]?.id ?? '', studentIds: [] }
    );
  }, [open, task, reset, classes.data]);

  const students = (classes.data ?? []).flatMap((c) => c.students.map((s) => ({ ...s, className: c.name })));

  const submit = handleSubmit(async (v) => {
    setServerError(null);
    try {
      const base = { title: v.title, subject: v.subject, description: v.description, instructions: v.instructions, priority: v.priority, dueDate: endOfDayIso(v.dueDate) };
      if (task) await taskApi.update(task.id, base);
      else await taskApi.create({ ...base, ...(v.target === 'class' ? { classId: v.classId } : { studentIds: v.studentIds }) });
      toast(task ? 'Homework updated.' : 'Homework created and sent to linked parents.');
      onSaved();
      onClose();
    } catch (e) {
      setServerError(e instanceof ApiClientError && e.details ? `${e.message} ${Object.values(e.details).flat().join(' ')}` : errorMessage(e));
    }
  });

  return (
    <Dialog open={open} onClose={isSubmitting ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={submit} noValidate>
        <DialogTitle>{editing ? 'Edit homework' : 'Create homework'}</DialogTitle>
        <DialogContent sx={{ display: 'grid', gap: 2, pt: '8px !important' }}>
          {serverError && <Alert severity="error">{serverError}</Alert>}
          <TextField label="Title" {...register('title')} error={Boolean(errors.title)} helperText={errors.title?.message} required />
          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))' }}>
            <TextField label="Subject" {...register('subject')} error={Boolean(errors.subject)} helperText={errors.subject?.message} required />
            <TextField label="Due date" type="date" InputLabelProps={{ shrink: true }} {...register('dueDate')} error={Boolean(errors.dueDate)} helperText={errors.dueDate?.message} required />
            <Controller name="priority" control={control} render={({ field }) => (
              <TextField select label="Priority" {...field}><MenuItem value="low">Low</MenuItem><MenuItem value="medium">Medium</MenuItem><MenuItem value="high">High</MenuItem></TextField>
            )} />
          </div>
          <TextField label="Description" multiline minRows={2} {...register('description')} />
          <TextField label="Instructions for students and parents" multiline minRows={2} {...register('instructions')} />

          {!editing && (
            <>
              <Controller name="target" control={control} render={({ field }) => (
                <RadioGroup row {...field} aria-label="Who is this for?">
                  <FormControlLabel value="class" control={<Radio />} label="Whole class" />
                  <FormControlLabel value="students" control={<Radio />} label="Specific students" />
                </RadioGroup>
              )} />
              {classes.loading && <Alert severity="info">Loading your classes...</Alert>}
              {classes.error && <Alert severity="error">{classes.error}</Alert>}
              {target === 'class' ? (
                <Controller name="classId" control={control} render={({ field }) => (
                  <TextField select label="Class" {...field} error={Boolean(errors.classId)} helperText={errors.classId?.message ?? (classId ? undefined : 'You can only assign to classes you teach.')}>
                    {(classes.data ?? []).map((c) => <MenuItem key={c.id} value={c.id}>{c.name} ({c.students.length} students)</MenuItem>)}
                  </TextField>
                )} />
              ) : (
                <Controller name="studentIds" control={control} render={({ field }) => (
                  <FormControl error={Boolean(errors.studentIds)}>
                    <InputLabel id="students-label">Students</InputLabel>
                    <Select labelId="students-label" label="Students" multiple value={field.value} onChange={field.onChange}
                      renderValue={(ids) => students.filter((s) => ids.includes(s.id)).map((s) => s.name).join(', ')}>
                      {students.map((s) => (
                        <MenuItem key={s.id} value={s.id}><Checkbox checked={field.value.includes(s.id)} /><ListItemText primary={s.name} secondary={s.className} /></MenuItem>
                      ))}
                    </Select>
                    <FormHelperText>{errors.studentIds?.message as string | undefined}</FormHelperText>
                  </FormControl>
                )} />
              )}
            </>
          )}
          {editing && <Alert severity="info">The class or students cannot be changed after creating homework. Delete it and create a new one if the target is wrong.</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>{isSubmitting ? 'Saving...' : editing ? 'Save changes' : 'Create homework'}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
