import { Accordion, AccordionDetails, AccordionSummary, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { ChevronDown, Users } from 'lucide-react';
import cs from '../../components/common/common.module.css';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import { PageHeader } from '../../components/common/PageHeader';
import { ListSkeleton } from '../../components/common/Skeletons';
import { useAsync } from '../../hooks/useAsync';
import { classApi } from '../../services/endpoints';

export default function ClassesPage() {
  const { data, loading, error, reload } = useAsync(() => classApi.list(), []);
  return (
    <>
      <PageHeader title="Classes" subtitle="Students in the classes you teach, their linked parents and homework progress." />
      {loading && !data ? <ListSkeleton rows={2} /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : data && data.length === 0 ? (
        <EmptyState icon={<Users size={24} />} title="No classes assigned" text="Ask the school administrator to assign you to a class." />
      ) : (
        (data ?? []).map((c) => (
          <Accordion key={c.id} defaultExpanded disableGutters variant="outlined" sx={{ mb: 2, borderRadius: '18px !important', '&::before': { display: 'none' } }}>
            <AccordionSummary expandIcon={<ChevronDown size={18} />}><strong>{c.name}</strong>&nbsp;<span className={cs.rowMeta}>· {c.students.length} students</span></AccordionSummary>
            <AccordionDetails sx={{ p: 0 }}>
              <div className={cs.scroll}>
                <Table size="small" aria-label={`${c.name} students`}>
                  <TableHead><TableRow><TableCell>Student</TableCell><TableCell>Student code</TableCell><TableCell>Parents</TableCell><TableCell align="right">Assignments</TableCell><TableCell align="right">Completed</TableCell><TableCell align="right">Overdue</TableCell></TableRow></TableHead>
                  <TableBody>
                    {c.students.map((s) => (
                      <TableRow key={s.id} hover>
                        <TableCell>{s.name}</TableCell><TableCell>{s.studentCode ?? '-'}</TableCell>
                        <TableCell>{s.parents.map((p) => p.name).join(', ') || '-'}</TableCell>
                        <TableCell align="right">{s.assignments}</TableCell><TableCell align="right">{s.completed}</TableCell>
                        <TableCell align="right" sx={{ color: s.overdue ? 'error.main' : undefined, fontWeight: s.overdue ? 700 : 400 }}>{s.overdue}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </AccordionDetails>
          </Accordion>
        ))
      )}
    </>
  );
}
