import { SubTask } from '../models/SubTask';
import { Task } from '../models/Task';
import { User, UserDoc } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { sameId } from '../utils/http';
import { notify } from './notificationService';
import { toStepView } from './taskService';

// A parent may only plan work for their own child, and only for tasks assigned to that child.
async function assertParentCanPlan(parent: UserDoc, taskId: string, studentId: string) {
  if (!parent.linkedStudentIds.some((id) => sameId(id, studentId))) throw ApiError.forbidden('You can only plan tasks for your own children.');
  const task = await Task.findById(taskId);
  if (!task || !task.assignedStudentIds.some((id) => sameId(id, studentId))) throw ApiError.notFound('Task not found.');
  return task;
}

export interface PlanStepInput {
  id?: string;
  title: string;
  note: string;
  expectedDurationMins?: number | null;
  batch: number;
}

export async function savePlan(parent: UserDoc, taskId: string, studentId: string, steps: PlanStepInput[]) {
  await assertParentCanPlan(parent, taskId, studentId);
  const existing = await SubTask.find({ taskId, studentId });
  const incomingIds = new Set(steps.filter((s) => s.id).map((s) => s.id!));

  // Remove draft steps the parent deleted. Released or finished steps are never removed here.
  const toDelete = existing.filter((e) => e.releaseStatus === 'draft' && !incomingIds.has(String(e._id)));
  if (toDelete.length) await SubTask.deleteMany({ _id: { $in: toDelete.map((d) => d._id) } });

  for (const [index, step] of steps.entries()) {
    const found = step.id ? existing.find((e) => String(e._id) === step.id) : undefined;
    if (step.id && !found) throw ApiError.badRequest('One of the steps no longer exists. Refresh and try again.');
    if (found) {
      if (found.releaseStatus === 'draft') {
        found.set({ title: step.title, note: step.note, expectedDurationMins: step.expectedDurationMins ?? undefined, batch: step.batch, order: index });
        await found.save();
      } else if (found.order !== index) {
        found.order = index; // released steps keep their content; only the list position can change
        await found.save();
      }
    } else {
      await SubTask.create({
        taskId,
        studentId,
        createdByParentId: parent._id,
        title: step.title,
        note: step.note,
        expectedDurationMins: step.expectedDurationMins ?? undefined,
        batch: step.batch,
        order: index,
      });
    }
  }
  const saved = await SubTask.find({ taskId, studentId }).sort({ batch: 1, order: 1 });
  return saved.map(toStepView);
}

export async function releaseBatch(parent: UserDoc, taskId: string, studentId: string, batch: number) {
  const task = await assertParentCanPlan(parent, taskId, studentId);
  const result = await SubTask.updateMany(
    { taskId, studentId, batch, releaseStatus: 'draft' },
    { releaseStatus: 'released', releasedAt: new Date() }
  );
  if (result.modifiedCount === 0) throw ApiError.conflict('There are no unreleased steps in that batch.');

  await notify([studentId], {
    title: `New steps for ${task.title}`,
    body: `${result.modifiedCount} step${result.modifiedCount > 1 ? 's' : ''} released. Open My homework to start.`,
    type: 'release',
    relatedId: task._id,
  });
  const saved = await SubTask.find({ taskId, studentId }).sort({ batch: 1, order: 1 });
  return { released: result.modifiedCount, steps: saved.map(toStepView) };
}

async function ownReleasedStep(student: UserDoc, id: string) {
  const step = await SubTask.findOne({ _id: id, studentId: student._id, releaseStatus: 'released' });
  if (!step) throw ApiError.notFound('Step not found.');
  return step;
}

export async function startStep(student: UserDoc, id: string) {
  const step = await ownReleasedStep(student, id);
  if (step.status !== 'todo') throw ApiError.conflict('This step has already been started.');
  step.status = 'in_progress';
  step.startedAt = new Date();
  await step.save();
  return toStepView(step);
}

export async function completeStep(student: UserDoc, id: string) {
  const step = await ownReleasedStep(student, id);
  if (step.status === 'completed') throw ApiError.conflict('This step is already completed.');
  step.status = 'completed';
  step.completedAt = new Date();
  await step.save();

  const task = await Task.findById(step.taskId);
  const all = await SubTask.find({ taskId: step.taskId, studentId: student._id });
  const allDone = all.length > 0 && all.every((s) => s.status === 'completed');
  const parents = await User.find({ role: 'parent', linkedStudentIds: student._id }).select('_id');

  if (task) {
    await notify(parents.map((p) => p._id), {
      title: `${student.name} finished a step`,
      body: `${step.title} (${task.title})`,
      type: 'progress',
      relatedId: task._id,
    });
    if (allDone) {
      await notify([task.createdBy, ...parents.map((p) => p._id)], {
        title: `${student.name} completed ${task.title}`,
        body: 'All steps are done.',
        type: 'progress',
        relatedId: task._id,
      });
    }
  }
  return toStepView(step);
}

