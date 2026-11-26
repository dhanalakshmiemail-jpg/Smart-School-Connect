import { FilterQuery, Types } from 'mongoose';
import { ClassModel } from '../models/Class';
import { SubTask, SubTaskDoc } from '../models/SubTask';
import { ITask, Task } from '../models/Task';
import { User, UserDoc } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { sameId, uniqueIds } from '../utils/http';
import { notify } from './notificationService';

export type ProgressBase = 'pending' | 'in_progress' | 'completed';
export type ProgressStatus = ProgressBase | 'overdue';

export function toStepView(s: SubTaskDoc) {
  const seconds = s.startedAt && s.completedAt ? Math.max(0, Math.round((+s.completedAt - +s.startedAt) / 1000)) : null;
  return {
    id: String(s._id),
    taskId: String(s.taskId),
    studentId: String(s.studentId),
    title: s.title,
    note: s.note,
    expectedDurationMins: s.expectedDurationMins ?? null,
    order: s.order,
    batch: s.batch,
    releaseStatus: s.releaseStatus,
    status: s.status,
    releasedAt: s.releasedAt ?? null,
    startedAt: s.startedAt ?? null,
    completedAt: s.completedAt ?? null,
    // Only calculated from real timestamps. No start time means no duration.
    actualDurationSeconds: seconds,
  };
}
export type StepView = ReturnType<typeof toStepView>;

export function computeProgress(steps: SubTaskDoc[], dueDate: Date) {
  const total = steps.length;
  const released = steps.filter((s) => s.releaseStatus === 'released').length;
  const completed = steps.filter((s) => s.status === 'completed').length;
  const started = steps.some((s) => s.status !== 'todo');
  const base: ProgressBase = total > 0 && completed === total ? 'completed' : completed > 0 || started ? 'in_progress' : 'pending';
  const overdue = base !== 'completed' && dueDate.getTime() < Date.now();
  const status: ProgressStatus = overdue ? 'overdue' : base;
  return { total, released, completed, base, overdue, status };
}

export interface ProgressRow {
  student: { id: string; name: string };
  className: string | null;
  totalSteps: number;
  releasedSteps: number;
  completedSteps: number;
  status: ProgressStatus;
  overdue: boolean;
  steps: StepView[];
}

export function resolveChildIds(user: UserDoc, childId?: string): Types.ObjectId[] {
  if (childId) {
    if (!user.linkedStudentIds.some((id) => sameId(id, childId))) throw ApiError.forbidden('You can only view your own children.');
    return [new Types.ObjectId(childId)];
  }
  return user.linkedStudentIds;
}

// The single place that decides which tasks (and which student rows) a person may see.
export async function listTasks(user: UserDoc, opts: { childId?: string; taskId?: string } = {}) {
  let base: FilterQuery<ITask>;
  let scope: Types.ObjectId[] | null = null; // students whose progress this user may see

  if (user.role === 'teacher') {
    base = { createdBy: user._id };
  } else if (user.role === 'parent') {
    scope = resolveChildIds(user, opts.childId);
    base = { assignedStudentIds: { $in: scope } };
  } else {
    // Students only see tasks where a parent has released at least one step.
    const releasedTaskIds = await SubTask.distinct('taskId', { studentId: user._id, releaseStatus: 'released' });
    scope = [user._id];
    base = { _id: { $in: releasedTaskIds } };
  }
  const filter: FilterQuery<ITask> = opts.taskId ? { $and: [base, { _id: opts.taskId }] } : base;
  const tasks = await Task.find(filter).sort({ dueDate: 1 });

  const scopedStudents = (t: (typeof tasks)[number]) =>
    scope ? t.assignedStudentIds.filter((id) => scope!.some((s) => sameId(s, id))) : t.assignedStudentIds;

  const studentIds = uniqueIds(tasks.flatMap(scopedStudents));
  const taskIds = tasks.map((t) => t._id);

  const [students, steps, creators] = await Promise.all([
    User.find({ _id: { $in: studentIds } }).select('name classId'),
    SubTask.find({
      taskId: { $in: taskIds },
      studentId: { $in: studentIds },
      ...(user.role === 'student' ? { releaseStatus: 'released' } : {}),
    }).sort({ batch: 1, order: 1 }),
    User.find({ _id: { $in: tasks.map((t) => t.createdBy) } }).select('name'),
  ]);

  // For students, progress status must still reflect ALL steps; fetch unreleased ones only for counting.
  const hiddenSteps =
    user.role === 'student'
      ? await SubTask.find({ taskId: { $in: taskIds }, studentId: user._id, releaseStatus: 'draft' })
      : [];

  const classIds = [...new Set([...tasks.map((t) => String(t.classId ?? '')), ...students.map((s) => String(s.classId ?? ''))])].filter(Boolean);
  const classes = await ClassModel.find({ _id: { $in: classIds } });
  const className = (id?: unknown) => classes.find((c) => sameId(c._id, id))?.name ?? null;

  return tasks.map((t) => {
    const rows: ProgressRow[] = scopedStudents(t).map((sid) => {
      const stu = students.find((s) => sameId(s._id, sid));
      const own = steps.filter((s) => sameId(s.taskId, t._id) && sameId(s.studentId, sid));
      const hidden = hiddenSteps.filter((s) => sameId(s.taskId, t._id) && sameId(s.studentId, sid));
      const p = computeProgress([...own, ...hidden], t.dueDate);
      return {
        student: { id: String(sid), name: stu?.name ?? 'Student' },
        className: className(stu?.classId),
        // Students are never told how many unreleased steps exist.
        totalSteps: user.role === 'student' ? p.released : p.total,
        releasedSteps: p.released,
        completedSteps: p.completed,
        status: p.status,
        overdue: p.overdue,
        steps: own.map(toStepView),
      };
    });
    return {
      id: String(t._id),
      title: t.title,
      subject: t.subject,
      description: t.description,
      instructions: t.instructions,
      dueDate: t.dueDate,
      priority: t.priority,
      classId: t.classId ? String(t.classId) : null,
      className: className(t.classId),
      createdBy: { id: String(t.createdBy), name: creators.find((c) => sameId(c._id, t.createdBy))?.name ?? 'Teacher' },
      progress: rows,
    };
  });
}
export type TaskView = Awaited<ReturnType<typeof listTasks>>[number];

export async function getTask(user: UserDoc, id: string, childId?: string) {
  const [task] = await listTasks(user, { taskId: id, childId });
  if (!task) throw ApiError.notFound('Task not found.');
  return task;
}

// ---------- teacher actions ----------
async function teacherStudentScope(teacher: UserDoc) {
  const classes = await ClassModel.find({ teacherIds: teacher._id });
  return { classes, classIds: classes.map((c) => c._id) };
}

export async function createTask(
  teacher: UserDoc,
  input: Pick<ITask, 'title' | 'subject' | 'description' | 'instructions' | 'dueDate' | 'priority'> & { classId?: string; studentIds?: string[] }
) {
  const { classIds } = await teacherStudentScope(teacher);
  let students: UserDoc[];
  let classId: Types.ObjectId | undefined;

  if (input.classId) {
    if (!classIds.some((id) => sameId(id, input.classId))) throw ApiError.forbidden('You do not teach that class.');
    classId = new Types.ObjectId(input.classId);
    students = await User.find({ role: 'student', classId, status: 'active' });
  } else {
    students = await User.find({ _id: { $in: input.studentIds }, role: 'student', classId: { $in: classIds }, status: 'active' });
    if (students.length !== new Set(input.studentIds).size) {
      throw ApiError.forbidden('One or more students are not in your classes.');
    }
  }
  if (!students.length) throw ApiError.badRequest('That class has no students yet.');

  const studentIds = students.map((s) => s._id);
  const parents = await User.find({ role: 'parent', linkedStudentIds: { $in: studentIds }, status: 'active' }).select('_id');

  const task = await Task.create({
    title: input.title,
    subject: input.subject,
    description: input.description,
    instructions: input.instructions,
    dueDate: input.dueDate,
    priority: input.priority,
    createdBy: teacher._id,
    classId,
    assignedStudentIds: studentIds,
    assignedParentIds: parents.map((p) => p._id),
  });

  await notify(parents.map((p) => p._id), {
    title: `New homework: ${task.title}`,
    body: `${task.subject}, due ${task.dueDate.toDateString()}. Open Assignments to plan it.`,
    type: 'task',
    relatedId: task._id,
  });
  return getTask(teacher, String(task._id));
}

async function ownedTask(teacher: UserDoc, id: string) {
  const task = await Task.findById(id);
  if (!task || !sameId(task.createdBy, teacher._id)) throw ApiError.notFound('Task not found.');
  return task;
}

export async function updateTask(teacher: UserDoc, id: string, patch: Partial<ITask>) {
  const task = await ownedTask(teacher, id);
  task.set(patch);
  await task.save();
  if (patch.dueDate || patch.title) {
    await notify(task.assignedParentIds, { title: `Homework updated: ${task.title}`, body: `Due ${task.dueDate.toDateString()}.`, type: 'task', relatedId: task._id });
  }
  return getTask(teacher, id);
}

export async function deleteTask(teacher: UserDoc, id: string) {
  const task = await ownedTask(teacher, id);
  await SubTask.deleteMany({ taskId: task._id });
  await task.deleteOne();
}
