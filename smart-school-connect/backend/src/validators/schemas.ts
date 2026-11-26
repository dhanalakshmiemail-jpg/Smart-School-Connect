import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const idParam = z.object({ id: objectId });
export const taskIdParam = z.object({ taskId: objectId });
export const otherUserParam = z.object({ otherId: objectId });

// ---- auth / profile ----
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.').max(200),
});
export const studentLoginSchema = z.object({
  studentCode: z.string().trim().min(3, 'Enter your student code.').max(20),
  pin: z.string().regex(/^\d{4,6}$/, 'PIN must be 4 to 6 digits.'),
});
export const profileUpdateSchema = z.object({ name: z.string().trim().min(2, 'Name is too short.').max(80) });
export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password.'),
  newPassword: z.string().min(8, 'Use at least 8 characters.').max(100),
});

// ---- tasks ----
const taskBase = z.object({
  title: z.string().trim().min(3, 'Title needs at least 3 characters.').max(120),
  subject: z.string().trim().min(2, 'Add a subject.').max(40),
  description: z.string().trim().max(2000).default(''),
  instructions: z.string().trim().max(2000).default(''),
  dueDate: z.coerce.date(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});
export const taskCreateSchema = taskBase
  .extend({ classId: objectId.optional(), studentIds: z.array(objectId).max(60).optional() })
  .refine((v) => Boolean(v.classId) !== Boolean(v.studentIds?.length), {
    message: 'Choose either a whole class or specific students.',
    path: ['classId'],
  });
export const taskUpdateSchema = taskBase.partial();
export const taskListQuery = z.object({ childId: objectId.optional() });

// ---- parent task plan ----
export const planSchema = z.object({
  studentId: objectId,
  steps: z
    .array(
      z.object({
        id: objectId.optional(),
        title: z.string().trim().min(2, 'Each step needs a title.').max(120),
        note: z.string().trim().max(400).default(''),
        expectedDurationMins: z.number().int().min(1).max(600).nullish(),
        batch: z.number().int().min(1).max(10),
      })
    )
    .min(1, 'Add at least one step.')
    .max(20),
});
export const releaseSchema = z.object({ studentId: objectId, batch: z.number().int().min(1).max(10) });

// ---- messages ----
export const messageSendSchema = z
  .object({
    recipientIds: z.array(objectId).max(100).optional(),
    classId: objectId.optional(),
    subject: z.string().trim().max(100).optional(),
    body: z.string().trim().min(2, 'Write a message first.').max(1500),
    aiAssisted: z.boolean().default(false),
  })
  .refine((v) => Boolean(v.classId) || Boolean(v.recipientIds?.length), {
    message: 'Choose who should receive this message.',
    path: ['recipientIds'],
  });

// ---- AI ----
export const aiModes = ['improve', 'summarize', 'summarize_tasks', 'checklist', 'explain_task', 'steps', 'hint'] as const;
export const aiAssistSchema = z.object({
  mode: z.enum(aiModes),
  provider: z.enum(['gemini', 'nemotron']).optional(),
  text: z.string().trim().max(3000).optional(),
  tone: z.enum(['friendly', 'polite', 'concise', 'simplify', 'grammar']).default('friendly'),
  taskId: objectId.optional(),
  childId: objectId.optional(),
  question: z.string().trim().max(500).optional(),
});
