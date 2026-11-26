import * as subtasks from '../services/subtaskService';
import * as tasks from '../services/taskService';
import { asyncHandler, sendOk } from '../utils/http';

export const list = asyncHandler(async (req, res) => sendOk(res, { tasks: await tasks.listTasks(req.user!, { childId: req.query.childId as string | undefined }) }));
export const detail = asyncHandler(async (req, res) => sendOk(res, { task: await tasks.getTask(req.user!, req.params.id, req.query.childId as string | undefined) }));
export const create = asyncHandler(async (req, res) => sendOk(res, { task: await tasks.createTask(req.user!, req.body) }, 201));
export const update = asyncHandler(async (req, res) => sendOk(res, { task: await tasks.updateTask(req.user!, req.params.id, req.body) }));
export const remove = asyncHandler(async (req, res) => {
  await tasks.deleteTask(req.user!, req.params.id);
  sendOk(res, { deleted: true });
});

export const savePlan = asyncHandler(async (req, res) =>
  sendOk(res, { steps: await subtasks.savePlan(req.user!, req.params.taskId, req.body.studentId, req.body.steps) })
);
export const release = asyncHandler(async (req, res) =>
  sendOk(res, await subtasks.releaseBatch(req.user!, req.params.taskId, req.body.studentId, req.body.batch))
);
export const startStep = asyncHandler(async (req, res) => sendOk(res, { step: await subtasks.startStep(req.user!, req.params.id) }));
export const completeStep = asyncHandler(async (req, res) => sendOk(res, { step: await subtasks.completeStep(req.user!, req.params.id) }));
