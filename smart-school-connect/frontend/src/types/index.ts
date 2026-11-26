export type Role = 'teacher' | 'parent' | 'student';
export type Priority = 'low' | 'medium' | 'high';
export type ProgressStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';
export type StepStatus = 'todo' | 'in_progress' | 'completed';
export type ProviderId = 'gemini' | 'nemotron';

export interface ChildRef { id: string; name: string; className: string | null }
export interface ClassRef { id: string; name: string; grade: number }
export interface Profile {
  id: string; name: string; email: string; role: Role;
  studentCode?: string | null; className?: string | null; // student
  children?: ChildRef[]; // parent
  classes?: ClassRef[]; // teacher
}

export interface Step {
  id: string; taskId: string; studentId: string; title: string; note: string;
  expectedDurationMins: number | null; order: number; batch: number;
  releaseStatus: 'draft' | 'released'; status: StepStatus;
  releasedAt: string | null; startedAt: string | null; completedAt: string | null;
  actualDurationSeconds: number | null;
}
export interface ProgressRow {
  student: { id: string; name: string }; className: string | null;
  totalSteps: number; releasedSteps: number; completedSteps: number;
  status: ProgressStatus; overdue: boolean; steps: Step[];
}
export interface Task {
  id: string; title: string; subject: string; description: string; instructions: string;
  dueDate: string; priority: Priority; classId: string | null; className: string | null;
  createdBy: { id: string; name: string }; progress: ProgressRow[];
}
export interface TaskInput {
  title: string; subject: string; description: string; instructions: string;
  dueDate: string; priority: Priority; classId?: string; studentIds?: string[];
}

export interface PlanStepInput { id?: string; title: string; note: string; expectedDurationMins: number | null; batch: number }

export interface ClassStudent {
  id: string; name: string; studentCode: string | null; parents: { id: string; name: string }[];
  assignments: number; completed: number; overdue: number;
}
export interface SchoolClass { id: string; name: string; grade: number; section: string; students: ClassStudent[] }

export interface Contact { id: string; name: string; role: Role; context: string }
export interface Conversation {
  contact: Contact; unread: number;
  lastMessage: { body: string; sentAt: string; mine: boolean } | null;
}
export interface ChatMessage {
  id: string; senderId: string; recipientId: string; subject: string | null; body: string;
  sentAt: string; readAt: string | null; aiAssisted: boolean; mine: boolean;
}

export interface AppNotification {
  id: string; title: string; body: string; type: 'task' | 'release' | 'progress' | 'message';
  readAt?: string | null; createdAt: string;
}

export interface Counts { pending: number; in_progress: number; completed: number; overdue: number }
export interface Brief {
  taskId: string; title: string; subject: string; dueDate: string; status: ProgressStatus;
  completedSteps: number; releasedSteps: number; totalSteps: number; studentId: string; studentName: string;
}
export interface IncomingMessage { id: string; from: string; fromId: string; body: string; subject: string | null; sentAt: string; unread: boolean }

export interface TeacherDashboard {
  role: 'teacher'; tasksCreated: number; counts: Counts;
  students: { id: string; name: string; className: string; assignments: number; completed: number; overdue: number }[];
  recentMessages: IncomingMessage[];
  recentActivity: { id: string; title: string; taskTitle: string; studentName: string; completedAt: string }[];
  upcoming: { id: string; title: string; subject: string; dueDate: string; className: string | null; done: number; total: number }[];
}
export interface ParentDashboard {
  role: 'parent'; tasksReceived: number; recentMessages: IncomingMessage[];
  children: {
    id: string; name: string; counts: Counts; tasks: number; releasedSteps: number; pendingSteps: number;
    completedSteps: number; upcoming: Brief[]; needsPlanning: number;
  }[];
}
export interface StudentDashboard {
  role: 'student'; counts: Counts; openTasks: number; completedTasks: number;
  releasedSteps: number; completedSteps: number; upcoming: Brief[]; latestUpdate: AppNotification | null;
}
export type Dashboard = TeacherDashboard | ParentDashboard | StudentDashboard;

export interface AiProviderStatus { id: ProviderId; label: string; configured: boolean }
export interface AiStatus { providers: AiProviderStatus[]; available: boolean }
export interface AiResult { text: string; provider: { id: ProviderId; label: string }; generatedAt: string; disclaimer: string }
export type AiMode = 'improve' | 'summarize' | 'summarize_tasks' | 'checklist' | 'explain_task' | 'steps' | 'hint';
export interface AiRequest {
  mode: AiMode; provider?: ProviderId; text?: string;
  tone?: 'friendly' | 'polite' | 'concise' | 'simplify' | 'grammar';
  taskId?: string; childId?: string; question?: string;
}
