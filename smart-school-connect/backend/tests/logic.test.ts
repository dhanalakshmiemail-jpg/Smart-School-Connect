import assert from 'node:assert/strict';
import test from 'node:test';
import { threadKeyFor } from '../src/models/Message';
import { computeProgress } from '../src/services/taskService';
import { aiAssistSchema, loginSchema, messageSendSchema, planSchema, studentLoginSchema, taskCreateSchema } from '../src/validators/schemas';

const id = '507f1f77bcf86cd799439011';
const future = new Date(Date.now() + 86_400_000);
const past = new Date(Date.now() - 86_400_000);
const step = (status: 'todo' | 'in_progress' | 'completed', released = true) => ({ status, releaseStatus: released ? 'released' : 'draft' }) as never;

test('progress: no steps means pending', () => {
  assert.equal(computeProgress([], future).status, 'pending');
});

test('progress: some done means in progress, all done means completed', () => {
  assert.equal(computeProgress([step('completed'), step('todo', false)], future).base, 'in_progress');
  assert.equal(computeProgress([step('completed'), step('completed')], future).status, 'completed');
});

test('progress: unfinished work past the due date is overdue, finished work never is', () => {
  assert.equal(computeProgress([step('todo')], past).status, 'overdue');
  assert.equal(computeProgress([step('completed')], past).status, 'completed');
});

test('thread key is the same for both directions', () => {
  assert.equal(threadKeyFor('a', 'b'), threadKeyFor('b', 'a'));
});

test('login needs a valid email', () => {
  assert.equal(loginSchema.safeParse({ email: 'nope', password: 'x' }).success, false);
  assert.equal(loginSchema.safeParse({ email: 'A@B.com', password: 'x' }).success, true);
});

test('student PIN must be 4 to 6 digits', () => {
  assert.equal(studentLoginSchema.safeParse({ studentCode: 'STU-1001', pin: '12' }).success, false);
  assert.equal(studentLoginSchema.safeParse({ studentCode: 'STU-1001', pin: '1234' }).success, true);
});

test('a task targets a class OR students, never both and never neither', () => {
  const base = { title: 'Fractions', subject: 'Math', dueDate: '2030-01-01' };
  assert.equal(taskCreateSchema.safeParse({ ...base }).success, false);
  assert.equal(taskCreateSchema.safeParse({ ...base, classId: id, studentIds: [id] }).success, false);
  assert.equal(taskCreateSchema.safeParse({ ...base, classId: id }).success, true);
});

test('plan needs at least one step with a batch', () => {
  assert.equal(planSchema.safeParse({ studentId: id, steps: [] }).success, false);
  assert.equal(planSchema.safeParse({ studentId: id, steps: [{ title: 'Read', batch: 1 }] }).success, true);
});

test('message needs a recipient or class', () => {
  assert.equal(messageSendSchema.safeParse({ body: 'Hello there' }).success, false);
  assert.equal(messageSendSchema.safeParse({ body: 'Hello there', recipientIds: [id] }).success, true);
});

test('AI mode must be one of the supported modes', () => {
  assert.equal(aiAssistSchema.safeParse({ mode: 'write_my_homework' }).success, false);
  assert.equal(aiAssistSchema.parse({ mode: 'improve', text: 'hi there' }).tone, 'friendly');
});
