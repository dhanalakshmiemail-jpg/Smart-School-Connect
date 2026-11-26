import { PageSkeleton } from '../../components/common/Skeletons';
import ErrorState from '../../components/common/ErrorState';
import { useAsync } from '../../hooks/useAsync';
import { dashboardApi } from '../../services/endpoints';
import ParentOverview from './ParentOverview';
import StudentOverview from './StudentOverview';
import TeacherOverview from './TeacherOverview';

export default function OverviewPage() {
  const { data, loading, error, reload } = useAsync(() => dashboardApi.get(), []);
  if (!data && loading) return <PageSkeleton />;
  if (!data) return <ErrorState message={error ?? 'Could not load your overview.'} onRetry={reload} />;
  if (data.role === 'teacher') return <TeacherOverview data={data} />;
  if (data.role === 'parent') return <ParentOverview data={data} />;
  return <StudentOverview data={data} />;
}
