import { assist, aiStatus } from '../services/aiService';
import { teacherClasses } from '../services/classService';
import { getDashboard } from '../services/dashboardService';
import * as messages from '../services/messageService';
import * as notifications from '../services/notificationService';
import { asyncHandler, sendOk } from '../utils/http';

export const dashboard = asyncHandler(async (req, res) => sendOk(res, await getDashboard(req.user!)));
export const classes = asyncHandler(async (req, res) => sendOk(res, { classes: await teacherClasses(req.user!) }));

export const conversations = asyncHandler(async (req, res) => sendOk(res, { conversations: await messages.conversations(req.user!) }));
export const thread = asyncHandler(async (req, res) => sendOk(res, await messages.thread(req.user!, req.params.otherId)));
export const markThreadRead = asyncHandler(async (req, res) => {
  await messages.markThreadRead(req.user!, req.params.otherId);
  sendOk(res, { read: true });
});
export const sendMessage = asyncHandler(async (req, res) => sendOk(res, await messages.send(req.user!, req.body), 201));

export const listNotifications = asyncHandler(async (req, res) => sendOk(res, await notifications.listNotifications(req.user!)));
export const readNotification = asyncHandler(async (req, res) => sendOk(res, { notification: await notifications.markRead(req.user!, req.params.id) }));
export const readAllNotifications = asyncHandler(async (req, res) => {
  await notifications.markAllRead(req.user!);
  sendOk(res, { read: true });
});

export const aiStatusHandler = asyncHandler(async (_req, res) => sendOk(res, aiStatus()));
export const aiAssist = asyncHandler(async (req, res) => sendOk(res, await assist(req.user!, req.body)));
