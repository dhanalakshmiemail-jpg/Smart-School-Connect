import { api } from './api';
import type {
  AiRequest, AiResult, AiStatus, AppNotification, ChatMessage, Contact, Conversation, Dashboard, PlanStepInput,
  Profile, SchoolClass, Step, Task, TaskInput,
} from '../types';

const q = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && s.set(k, v));
  const out = s.toString();
  return out ? `?${out}` : '';
};

export const authApi = {
  login: (email: string, password: string) => api.post<{ user: Profile }>('/auth/login', { email, password }),
  studentLogin: (studentCode: string, pin: string) => api.post<{ user: Profile }>('/auth/student-login', { studentCode, pin }),
  logout: () => api.post<{ loggedOut: boolean }>('/auth/logout'),
  me: () => api.get<{ user: Profile }>('/auth/me'),
  updateProfile: (name: string) => api.patch<{ user: Profile }>('/profile', { name }),
  changePassword: (currentPassword: string, newPassword: string) => api.post<{ changed: boolean }>('/profile/password', { currentPassword, newPassword }),
};

export const dashboardApi = { get: () => api.get<Dashboard>('/dashboard') };
export const classApi = { list: () => api.get<{ classes: SchoolClass[] }>('/classes').then((d) => d.classes) };

export const taskApi = {
  list: (childId?: string) => api.get<{ tasks: Task[] }>(`/tasks${q({ childId })}`).then((d) => d.tasks),
  get: (id: string, childId?: string) => api.get<{ task: Task }>(`/tasks/${id}${q({ childId })}`).then((d) => d.task),
  create: (input: TaskInput) => api.post<{ task: Task }>('/tasks', input).then((d) => d.task),
  update: (id: string, input: Partial<Omit<TaskInput, 'classId' | 'studentIds'>>) => api.patch<{ task: Task }>(`/tasks/${id}`, input).then((d) => d.task),
  remove: (id: string) => api.delete<{ deleted: boolean }>(`/tasks/${id}`),
  savePlan: (taskId: string, studentId: string, steps: PlanStepInput[]) => api.put<{ steps: Step[] }>(`/subtasks/plan/${taskId}`, { studentId, steps }).then((d) => d.steps),
  release: (taskId: string, studentId: string, batch: number) => api.post<{ released: number; steps: Step[] }>(`/subtasks/release/${taskId}`, { studentId, batch }),
  startStep: (id: string) => api.patch<{ step: Step }>(`/subtasks/${id}/start`).then((d) => d.step),
  completeStep: (id: string) => api.patch<{ step: Step }>(`/subtasks/${id}/complete`).then((d) => d.step),
};

export const messageApi = {
  conversations: () => api.get<{ conversations: Conversation[] }>('/messages/conversations').then((d) => d.conversations),
  thread: (otherId: string) => api.get<{ contact: Contact; messages: ChatMessage[] }>(`/messages/thread/${otherId}`),
  markRead: (otherId: string) => api.patch<{ read: boolean }>(`/messages/thread/${otherId}/read`),
  send: (data: { recipientIds?: string[]; classId?: string; subject?: string; body: string; aiAssisted: boolean }) =>
    api.post<{ sentTo: number }>('/messages', data),
};

export const notificationApi = {
  list: () => api.get<{ items: AppNotification[]; unreadCount: number }>('/notifications'),
  read: (id: string) => api.patch<unknown>(`/notifications/${id}/read`),
  readAll: () => api.post<unknown>('/notifications/read-all'),
};

export const aiApi = {
  status: () => api.get<AiStatus>('/ai/status'),
  assist: (req: AiRequest) => api.post<AiResult>('/ai/assist', req),
};
