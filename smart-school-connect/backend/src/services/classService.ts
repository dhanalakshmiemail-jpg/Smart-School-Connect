import { ClassModel } from '../models/Class';
import { User, UserDoc } from '../models/User';
import { sameId } from '../utils/http';
import { listTasks } from './taskService';

export async function teacherClasses(teacher: UserDoc) {
  const classes = await ClassModel.find({ teacherIds: teacher._id }).sort({ grade: 1, section: 1 });
  const students = await User.find({ role: 'student', classId: { $in: classes.map((c) => c._id) } }).select('name email studentCode classId');
  const parents = await User.find({ role: 'parent', linkedStudentIds: { $in: students.map((s) => s._id) } }).select('name linkedStudentIds');
  const rows = (await listTasks(teacher)).flatMap((t) => t.progress);

  return classes.map((c) => ({
    id: String(c._id),
    name: c.name,
    grade: c.grade,
    section: c.section,
    students: students
      .filter((s) => sameId(s.classId, c._id))
      .map((s) => {
        const mine = rows.filter((r) => r.student.id === String(s._id));
        return {
          id: String(s._id),
          name: s.name,
          studentCode: s.studentCode ?? null,
          parents: parents.filter((p) => p.linkedStudentIds.some((id) => sameId(id, s._id))).map((p) => ({ id: String(p._id), name: p.name })),
          assignments: mine.length,
          completed: mine.filter((r) => r.status === 'completed').length,
          overdue: mine.filter((r) => r.status === 'overdue').length,
        };
      }),
  }));
}
