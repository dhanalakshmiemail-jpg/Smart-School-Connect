import { Router } from 'express';
import { authenticate, authorize } from '../middleware/authMiddleware';
import { aiLimiter, loginLimiter } from '../middleware/securityMiddleware';
import { validate } from '../middleware/validate';
import * as auth from '../controllers/authController';
import * as task from '../controllers/taskController';
import * as misc from '../controllers/miscController';
import * as v from '../validators/schemas';

const router = Router();

// ---- auth (public) ----
router.post('/auth/login', loginLimiter, validate({ body: v.loginSchema }), auth.login);
router.post('/auth/student-login', loginLimiter, validate({ body: v.studentLoginSchema }), auth.studentLogin);
router.post('/auth/logout', auth.logout);

// ---- everything below needs a signed-in user ----
router.use(authenticate);

router.get('/auth/me', auth.me);
router.get('/profile', auth.me);
router.patch('/profile', validate({ body: v.profileUpdateSchema }), auth.updateProfile);
router.post('/profile/password', validate({ body: v.passwordChangeSchema }), auth.changePassword);

router.get('/dashboard', misc.dashboard);
router.get('/classes', authorize('teacher'), misc.classes);

// ---- tasks ----
router.get('/tasks', validate({ query: v.taskListQuery }), task.list);
router.post('/tasks', authorize('teacher'), validate({ body: v.taskCreateSchema }), task.create);
router.get('/tasks/:id', validate({ params: v.idParam, query: v.taskListQuery }), task.detail);
router.patch('/tasks/:id', authorize('teacher'), validate({ params: v.idParam, body: v.taskUpdateSchema }), task.update);
router.delete('/tasks/:id', authorize('teacher'), validate({ params: v.idParam }), task.remove);

// ---- subtasks / batches ----
router.put('/subtasks/plan/:taskId', authorize('parent'), validate({ params: v.taskIdParam, body: v.planSchema }), task.savePlan);
router.post('/subtasks/release/:taskId', authorize('parent'), validate({ params: v.taskIdParam, body: v.releaseSchema }), task.release);
router.patch('/subtasks/:id/start', authorize('student'), validate({ params: v.idParam }), task.startStep);
router.patch('/subtasks/:id/complete', authorize('student'), validate({ params: v.idParam }), task.completeStep);

// ---- messages (teachers and parents only) ----
router.get('/messages/conversations', authorize('teacher', 'parent'), misc.conversations);
router.get('/messages/thread/:otherId', authorize('teacher', 'parent'), validate({ params: v.otherUserParam }), misc.thread);
router.patch('/messages/thread/:otherId/read', authorize('teacher', 'parent'), validate({ params: v.otherUserParam }), misc.markThreadRead);
router.post('/messages', authorize('teacher', 'parent'), validate({ body: v.messageSendSchema }), misc.sendMessage);

// ---- notifications ----
router.get('/notifications', misc.listNotifications);
router.post('/notifications/read-all', misc.readAllNotifications);
router.patch('/notifications/:id/read', validate({ params: v.idParam }), misc.readNotification);

// ---- AI (provider keys stay on the server) ----
router.get('/ai/status', misc.aiStatusHandler);
router.post('/ai/assist', aiLimiter, validate({ body: v.aiAssistSchema }), misc.aiAssist);

export default router;
