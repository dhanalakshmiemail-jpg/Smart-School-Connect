import { SubTask } from '../models/SubTask';
import { UserDoc } from '../models/User';
import { Notification } from '../models/Notification';
import { ClassModel } from '../models/Class';
import { User } from '../models/User';
import { sameId } from '../utils/http';
import { recentIncoming } from './messageService';
import { ProgressRow, TaskView, listTasks } from './taskService';

const countBy = (rows: ProgressRow[]) => ({
  pending: rows.filter((r) => r.status === 'pending').length,
  in_progress: rows.filter((r) => r.status === 'in_progress').length,
  completed: rows.filter((r) => r.status === 'completed').length,
  overdue: rows.filter((r) => r.status === 'overdue').length,
});

const brief = (t: TaskView, r: ProgressRow) => ({
  taskId: t.id,
  title: t.title,
  subject: t.subject,
  dueDate: t.dueDate,
  status: r.status,
  completedSteps: r.completedSteps,
  releasedSteps: r.releasedSteps,
  totalSteps: r.totalSteps,
  studentId: r.student.id,
  studentName: r.student.name,
});

export async function getDashboard(user: UserDoc) {
  const tasks = await listTasks(user);
  const rows = tasks.flatMap((t) => t.progress.map((r) => ({ t, r })));

  if (user.role === 'teacher') {
    const classes = await ClassModel.find({ teacherIds: user._id });
    const taskIds = tasks.map((t) => t.id);
    const [recentSteps, messages, students] = await Promise.all([
      SubTask.find({ taskId: { $in: taskIds }, status: 'completed' }).sort({ completedAt: -1 }).limit(5),
      recentIncoming(user, 3),
      User.find({ role: 'student', classId: { $in: classes.map((c) => c._id) } }).select('name classId'),
    ]);
    const byStudent = students.map((s) => {
      const mine = rows.filter((x) => x.r.student.id === String(s._id)).map((x) => x.r);
      return { id: String(s._id), name: s.name, className: classes.find((c) => sameId(c._id, s.classId))?.name ?? '', assignments: mine.length, completed: mine.filter((m) => m.status === 'completed').length, overdue: mine.filter((m) => m.status === 'overdue').length };
    });
    return {
      role: 'teacher' as const,
      tasksCreated: tasks.length,
      counts: countBy(rows.map((x) => x.r)),
      students: byStudent,
      recentMessages: messages,
      recentActivity: recentSteps.map((s) => ({
        id: String(s._id),
        title: s.title,
        taskTitle: tasks.find((t) => t.id === String(s.taskId))?.title ?? '',
        studentName: students.find((st) => sameId(st._id, s.studentId))?.name ?? '',
        completedAt: s.completedAt,
      })),
      upcoming: tasks.filter((t) => new Date(t.dueDate).getTime() >= Date.now()).slice(0, 4).map((t) => ({ id: t.id, title: t.title, subject: t.subject, dueDate: t.dueDate, className: t.className, done: t.progress.filter((p) => p.status === 'completed').length, total: t.progress.length })),
    };
  }

  if (user.role === 'parent') {
    const kids = await User.find({ _id: { $in: user.linkedStudentIds } }).select('name classId');
    const messages = await recentIncoming(user, 3);
    return {
      role: 'parent' as const,
      tasksReceived: tasks.length,
      children: kids.map((k) => {
        const mine = rows.filter((x) => x.r.student.id === String(k._id));
        const steps = mine.flatMap((x) => x.r.steps);
        return {
          id: String(k._id),
          name: k.name,
          counts: countBy(mine.map((x) => x.r)),
          tasks: mine.length,
          releasedSteps: steps.filter((s) => s.releaseStatus === 'released').length,
          pendingSteps: steps.filter((s) => s.status !== 'completed').length,
          completedSteps: steps.filter((s) => s.status === 'completed').length,
          upcoming: mine.filter((x) => x.r.status !== 'completed').slice(0, 4).map((x) => brief(x.t, x.r)),
          needsPlanning: mine.filter((x) => x.r.totalSteps === 0).length,
        };
      }),
      recentMessages: messages,
    };
  }

  const myRows = rows.map((x) => x.r);
  const released = myRows.reduce((n, r) => n + r.releasedSteps, 0);
  const done = myRows.reduce((n, r) => n + r.completedSteps, 0);
  const latest = await Notification.findOne({ recipientId: user._id }).sort({ createdAt: -1 });
  return {
    role: 'student' as const,
    counts: countBy(myRows),
    openTasks: myRows.filter((r) => r.status !== 'completed').length,
    completedTasks: myRows.filter((r) => r.status === 'completed').length,
    releasedSteps: released,
    completedSteps: done,
    upcoming: rows.filter((x) => x.r.status !== 'completed').map((x) => brief(x.t, x.r)),
    latestUpdate: latest ? latest.toJSON() : null,
  };
}
