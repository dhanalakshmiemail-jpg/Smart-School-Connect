import { Navigate, createBrowserRouter } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { RequireAuth, RequireRole } from '../features/auth/RequireAuth';
import LoginPage from '../features/auth/LoginPage';
import OverviewPage from '../features/dashboard/OverviewPage';
import TeacherHomeworkPage from '../features/tasks/TeacherHomeworkPage';
import TeacherTaskDetailPage from '../features/tasks/TeacherTaskDetailPage';
import ParentAssignmentsPage from '../features/tasks/ParentAssignmentsPage';
import PlannerPage from '../features/tasks/PlannerPage';
import ParentProgressPage from '../features/tasks/ParentProgressPage';
import StudentTodoPage from '../features/tasks/StudentTodoPage';
import StudentTaskPage from '../features/tasks/StudentTaskPage';
import ClassesPage from '../features/teacher/ClassesPage';
import MessagesPage from '../features/messages/MessagesPage';
import AiAssistantPage from '../features/ai/AiAssistantPage';
import NotificationsPage from '../features/notifications/NotificationsPage';
import ProfilePage from '../features/profile/ProfilePage';
import NotFoundPage from '../pages/NotFoundPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <OverviewPage /> },
          // teacher
          { path: 'homework', element: <RequireRole roles={['teacher']}><TeacherHomeworkPage /></RequireRole> },
          { path: 'homework/:id', element: <RequireRole roles={['teacher']}><TeacherTaskDetailPage /></RequireRole> },
          { path: 'classes', element: <RequireRole roles={['teacher']}><ClassesPage /></RequireRole> },
          // parent
          { path: 'assignments', element: <RequireRole roles={['parent']}><ParentAssignmentsPage /></RequireRole> },
          { path: 'planner/:taskId', element: <RequireRole roles={['parent']}><PlannerPage /></RequireRole> },
          { path: 'progress', element: <RequireRole roles={['parent']}><ParentProgressPage /></RequireRole> },
          // student
          { path: 'todo', element: <RequireRole roles={['student']}><StudentTodoPage /></RequireRole> },
          { path: 'todo/:id', element: <RequireRole roles={['student']}><StudentTaskPage /></RequireRole> },
          { path: 'updates', element: <RequireRole roles={['student']}><NotificationsPage title="Updates" /></RequireRole> },
          // shared
          { path: 'messages', element: <RequireRole roles={['teacher', 'parent']}><MessagesPage /></RequireRole> },
          { path: 'ai', element: <AiAssistantPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'dashboard', element: <Navigate to="/" replace /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]);
