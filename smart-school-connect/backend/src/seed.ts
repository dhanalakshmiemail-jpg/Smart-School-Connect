import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDatabase } from './config/database';
import { env } from './config/env';
import { ClassModel } from './models/Class';
import { Message, threadKeyFor } from './models/Message';
import { Notification } from './models/Notification';
import { SubTask } from './models/SubTask';
import { Task } from './models/Task';
import { User } from './models/User';

// DEMO DATA ONLY. These credentials are public and must never be used in production.
const DEMO_PASSWORD = 'Demo@1234';

async function main() {
  if (env.isProduction && env.ALLOW_SEED !== 'true') {
    throw new Error('Refusing to seed while NODE_ENV=production. Set ALLOW_SEED=true only if you really mean it.');
  }
  await connectDatabase();
  await Promise.all([User.deleteMany({}), ClassModel.deleteMany({}), Task.deleteMany({}), SubTask.deleteMany({}), Message.deleteMany({}), Notification.deleteMany({})]);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const pin = (p: string) => bcrypt.hash(p, 10);
  const endOfDay = (offsetDays: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    d.setHours(23, 59, 0, 0);
    return d;
  };
  const ago = (mins: number) => new Date(Date.now() - mins * 60_000);

  // ---- teachers & classes ----
  const taylor = await User.create({ name: 'Ms. Taylor', email: 'teacher@smartschool.demo', passwordHash, role: 'teacher' });
  const rao = await User.create({ name: 'Mr. Rao', email: 'rao@smartschool.demo', passwordHash, role: 'teacher' });
  const class8A = await ClassModel.create({ name: 'Grade 8A', grade: 8, section: 'A', teacherIds: [taylor._id] });
  const class9A = await ClassModel.create({ name: 'Grade 9A', grade: 9, section: 'A', teacherIds: [rao._id] });

  // ---- students ----
  const mkStudent = async (name: string, email: string, code: string, pinValue: string, classId: unknown) =>
    User.create({ name, email, passwordHash, role: 'student', classId, studentCode: code, studentPinHash: await pin(pinValue) });
  const alex = await mkStudent('Alex Morgan', 'student@smartschool.demo', 'STU-1001', '1234', class8A._id);
  const priya = await mkStudent('Priya Shah', 'priya@smartschool.demo', 'STU-1002', '2345', class8A._id);
  const mia = await mkStudent('Mia Morgan', 'mia@smartschool.demo', 'STU-1003', '3456', class9A._id);
  const sam = await mkStudent('Sam Lee', 'sam@smartschool.demo', 'STU-1004', '4567', class9A._id);

  // ---- parents (Jordan has two children to demo the child selector) ----
  const jordan = await User.create({ name: 'Jordan Morgan', email: 'parent@smartschool.demo', passwordHash, role: 'parent', linkedStudentIds: [alex._id, mia._id] });
  const meera = await User.create({ name: 'Meera Shah', email: 'meera@smartschool.demo', passwordHash, role: 'parent', linkedStudentIds: [priya._id] });
  const chris = await User.create({ name: 'Chris Lee', email: 'chris@smartschool.demo', passwordHash, role: 'parent', linkedStudentIds: [sam._id] });
  await User.updateOne({ _id: alex._id }, { linkedParentIds: [jordan._id] });
  await User.updateOne({ _id: mia._id }, { linkedParentIds: [jordan._id] });
  await User.updateOne({ _id: priya._id }, { linkedParentIds: [meera._id] });
  await User.updateOne({ _id: sam._id }, { linkedParentIds: [chris._id] });

  // ---- tasks ----
  const mkTask = (teacher: typeof taylor, cls: typeof class8A, students: Array<typeof alex>, parents: Array<typeof jordan>, data: { title: string; subject: string; description: string; instructions: string; due: number; priority: 'low' | 'medium' | 'high' }) =>
    Task.create({
      title: data.title, subject: data.subject, description: data.description, instructions: data.instructions,
      dueDate: endOfDay(data.due), priority: data.priority, createdBy: teacher._id, classId: cls._id,
      assignedStudentIds: students.map((s) => s._id), assignedParentIds: parents.map((p) => p._id),
    });

  const frac = await mkTask(taylor, class8A, [alex, priya], [jordan, meera], { title: 'Fractions worksheet', subject: 'Math', description: 'Practice adding and subtracting fractions with unlike denominators.', instructions: 'Complete questions 1 to 20 on page 54. Show your working for every question.', due: 0, priority: 'high' });
  const forces = await mkTask(taylor, class8A, [alex, priya], [jordan, meera], { title: 'Chapter 4: Forces and motion', subject: 'Science', description: 'Read chapter 4 and answer the review questions.', instructions: 'Read pages 40 to 45. Answer review questions 1 to 6. Draw one force diagram.', due: 1, priority: 'medium' });
  await mkTask(taylor, class8A, [alex, priya], [jordan, meera], { title: 'Persuasive essay', subject: 'English', description: 'Write a persuasive essay about a school rule you would change.', instructions: 'About 400 words. Include a claim, two reasons and a conclusion.', due: 3, priority: 'medium' });
  const quiz = await mkTask(taylor, class8A, [alex, priya], [jordan, meera], { title: 'Chapter 3 review sheet', subject: 'Science', description: 'Revision sheet for the chapter 3 quiz.', instructions: 'Complete the sheet and bring it to class.', due: -2, priority: 'low' });
  const map = await mkTask(rao, class9A, [mia, sam], [jordan, chris], { title: 'Map skills practice', subject: 'Geography', description: 'Practice reading grid references and scale on the map.', instructions: 'Label the physical map and answer the six scale questions.', due: 4, priority: 'medium' });
  await mkTask(rao, class9A, [mia, sam], [jordan, chris], { title: 'Roman Empire timeline', subject: 'History', description: 'Create a timeline of key events.', instructions: 'Include at least 8 events with dates.', due: 2, priority: 'low' });

  // ---- parent plans (steps) ----
  const step = (t: typeof frac, s: typeof alex, parent: typeof jordan, o: { title: string; note?: string; mins?: number; batch: number; order: number; released?: boolean; status?: 'todo' | 'in_progress' | 'completed'; startedAt?: Date; completedAt?: Date }) =>
    SubTask.create({
      taskId: t._id, studentId: s._id, createdByParentId: parent._id, title: o.title, note: o.note ?? '', expectedDurationMins: o.mins,
      batch: o.batch, order: o.order, releaseStatus: o.released ? 'released' : 'draft', releasedAt: o.released ? ago(300) : undefined,
      status: o.status ?? 'todo', startedAt: o.startedAt, completedAt: o.completedAt,
    });

  // Alex / Fractions: batch 1 done (with real start + finish times), batch 2 not released yet
  await step(frac, alex, jordan, { title: 'Questions 1 to 10', note: 'Warm-up set. Take a short break after.', mins: 25, batch: 1, order: 0, released: true, status: 'completed', startedAt: ago(150), completedAt: ago(122) });
  await step(frac, alex, jordan, { title: 'Questions 11 to 20', note: 'Check each answer before moving on.', mins: 30, batch: 2, order: 1 });
  // Alex / Forces: batch 1 released and in progress
  await step(forces, alex, jordan, { title: 'Read pages 40 to 45', mins: 20, batch: 1, order: 0, released: true, status: 'in_progress', startedAt: ago(10) });
  await step(forces, alex, jordan, { title: 'Answer review questions 1 to 6', mins: 25, batch: 1, order: 1, released: true });
  await step(forces, alex, jordan, { title: 'Draw one force diagram', note: 'Label the arrows.', mins: 15, batch: 2, order: 2 });
  // Alex / Review sheet: finished without a recorded start time (so no duration is shown)
  await step(quiz, alex, jordan, { title: 'Complete the review sheet', batch: 1, order: 0, released: true, status: 'completed', completedAt: ago(2000) });
  // Priya / Fractions: one released step
  await step(frac, priya, meera, { title: 'Do the whole worksheet', mins: 45, batch: 1, order: 0, released: true });
  // Mia / Map skills: two released steps
  await step(map, mia, jordan, { title: 'Label the physical map', mins: 20, batch: 1, order: 0, released: true });
  await step(map, mia, jordan, { title: 'Answer the scale questions', mins: 20, batch: 1, order: 1, released: true });

  // ---- messages ----
  const msg = (from: typeof taylor, to: typeof jordan, body: string, minsAgo: number, extra: { subject?: string; read?: boolean; ai?: boolean } = {}) =>
    Message.create({ senderId: from._id, recipientId: to._id, threadKey: threadKeyFor(from._id, to._id), subject: extra.subject, body, sentAt: ago(minsAgo), readAt: extra.read ? ago(minsAgo - 5) : undefined, aiAssisted: extra.ai ?? false });

  await msg(taylor, jordan, 'Hello! Please remind Alex to bring his science notebook tomorrow. We will review chapter 4 together.', 1500, { subject: 'Science notebook', read: true });
  await msg(jordan, taylor, 'Thank you, Ms. Taylor. I will make sure he packs it tonight.', 1400, { read: true });
  await msg(taylor, jordan, 'Alex is doing well with fractions. The first batch of questions was finished on time.', 90, { subject: 'Fractions progress' });
  await msg(taylor, meera, 'Hello! Priya has a fractions worksheet due today. Please help her plan it into smaller steps.', 200, { subject: 'Fractions worksheet' });
  await msg(rao, jordan, 'Hi Jordan, Mia is ready to start the map skills task. Let me know if you have questions.', 600, { subject: 'Map skills' });

  // ---- notifications ----
  const note = (to: typeof jordan, title: string, body: string, type: 'task' | 'release' | 'progress' | 'message', minsAgo: number) =>
    Notification.create({ recipientId: to._id, title, body, type, createdAt: ago(minsAgo) });
  await note(jordan, 'New homework: Persuasive essay', 'English, due in 3 days. Open Assignments to plan it.', 'task', 300);
  await note(jordan, 'Alex finished a step', 'Questions 1 to 10 (Fractions worksheet)', 'progress', 122);
  await note(meera, 'New homework: Fractions worksheet', 'Math, due today. Open Assignments to plan it.', 'task', 400);
  await note(alex, 'New steps for Chapter 4: Forces and motion', '2 steps released. Open My homework to start.', 'release', 300);
  await note(taylor, 'Alex completed Chapter 3 review sheet', 'All steps are done.', 'progress', 2000);

  console.log('\nSeed complete. Demo accounts (demo only, password for all: ' + DEMO_PASSWORD + ')');
  console.log('  Teacher : teacher@smartschool.demo   (Grade 8A)   also rao@smartschool.demo (Grade 9A)');
  console.log('  Parent  : parent@smartschool.demo    (two children: Alex and Mia)   also meera@smartschool.demo');
  console.log('  Student : student@smartschool.demo   or student code STU-1001 with PIN 1234\n');
  void sam;
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err.message ?? err);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
