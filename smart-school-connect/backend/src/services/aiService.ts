import type { UserDoc } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { providers } from './ai/providers';
import type { ProviderId } from './ai/types';
import { TaskView, listTasks } from './taskService';

export const DISCLAIMER = 'AI suggestion — please review before using.';

export const aiStatus = () => {
  const list = providers.map((p) => ({ id: p.id, label: p.label, configured: p.isConfigured() }));
  return { providers: list, available: list.some((p) => p.configured) };
};

const MODES_BY_ROLE: Record<UserDoc['role'], string[]> = {
  teacher: ['improve', 'summarize'],
  parent: ['summarize_tasks', 'checklist'],
  student: ['explain_task', 'steps', 'hint'],
};

const RULES =
  'Use ONLY the information supplied in the prompt. Never invent grades, deadlines, teacher instructions, school announcements or facts. ' +
  'If something is not supplied, say you do not have it. Keep answers short, kind and clear. Plain text only (simple bullet points with "-" are fine).';

const fmt = (d: Date | string) => new Date(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const taskText = (t: TaskView) =>
  [`Title: ${t.title}`, `Subject: ${t.subject}`, `Due: ${fmt(t.dueDate)}`, t.description && `Description: ${t.description}`, t.instructions && `Teacher instructions: ${t.instructions}`]
    .filter(Boolean)
    .join('\n');

export interface AssistInput {
  mode: string;
  provider?: ProviderId;
  text?: string;
  tone: 'friendly' | 'polite' | 'concise' | 'simplify' | 'grammar';
  taskId?: string;
  childId?: string;
  question?: string;
}

function pickProvider(requested?: ProviderId) {
  if (requested) {
    const p = providers.find((x) => x.id === requested);
    if (!p || !p.isConfigured()) {
      throw new ApiError(503, `${p?.label ?? 'That AI provider'} is not configured on this server. Choose another provider or continue without AI.`, 'AI_NOT_CONFIGURED');
    }
    return p;
  }
  const first = providers.find((p) => p.isConfigured());
  if (!first) throw new ApiError(503, 'AI is not set up on this server yet. All school features still work without it.', 'AI_NOT_CONFIGURED');
  return first;
}

async function buildRequest(user: UserDoc, input: AssistInput): Promise<{ system: string; prompt: string }> {
  switch (input.mode) {
    case 'improve': {
      if (!input.text) throw ApiError.badRequest('Write a draft first.');
      const tones: Record<string, string> = {
        friendly: 'Make it warm and friendly.',
        polite: 'Make it polite and professional.',
        concise: 'Make it shorter and to the point.',
        simplify: 'Use simple, plain language that any parent can understand.',
        grammar: 'Only fix grammar, spelling and clarity. Keep the wording otherwise.',
      };
      return {
        system: `You help a teacher polish a message to parents. Keep every fact exactly as written. Do not add dates, names, grades or promises that are not in the draft. Return ONLY the improved message. ${RULES}`,
        prompt: `${tones[input.tone]}\n\nDraft:\n${input.text}`,
      };
    }
    case 'summarize': {
      if (!input.text) throw ApiError.badRequest('Paste the announcement to summarize.');
      return { system: `You summarize school announcements for busy parents. ${RULES}`, prompt: `Summarize in 3 short bullet points:\n\n${input.text}` };
    }
    case 'summarize_tasks': {
      const tasks = await listTasks(user, { childId: input.childId });
      const lines = tasks.flatMap((t) =>
        t.progress.map((r) => `${r.student.name} | ${t.subject}: ${t.title} | due ${fmt(t.dueDate)} | ${r.status.replace('_', ' ')} | steps done ${r.completedSteps} of ${r.totalSteps} (${r.releasedSteps} released)`)
      );
      return {
        system: `You help a parent understand their child's homework. Be supportive and non-judgmental. Never comment on ability or learning difficulties. ${RULES}`,
        prompt: `Summarize what is coming up and what needs attention first.\n\nHomework records:\n${lines.join('\n') || 'No homework yet.'}`,
      };
    }
    case 'checklist':
    case 'explain_task':
    case 'steps':
    case 'hint': {
      if (!input.taskId) throw ApiError.badRequest('Choose a task first.');
      const [task] = await listTasks(user, { taskId: input.taskId, childId: input.childId });
      if (!task) throw ApiError.notFound('Task not found.');
      const ctx = `Task details:\n${taskText(task)}`;
      if (input.mode === 'checklist') {
        return { system: `You help a parent turn a teacher's instruction into a simple checklist for a child. Suggest 3 to 6 small steps using only the task details. ${RULES}`, prompt: ctx };
      }
      if (input.mode === 'explain_task') {
        return { system: `You explain homework wording to a school student in simple, friendly language. Do not solve the homework. ${RULES}`, prompt: `${ctx}\n\nExplain what the student is being asked to do.` };
      }
      if (input.mode === 'steps') {
        return { system: `You break a homework instruction into small steps for a student. Do not do the work for them. ${RULES}`, prompt: `${ctx}\n\nGive 3 to 6 small steps.` };
      }
      return {
        system: `You are a study helper. Give hints and guiding questions only. NEVER write the final answer or complete the assignment for the student. ${RULES}`,
        prompt: `${ctx}\n\nStudent question: ${input.question || 'I am stuck. Can I have a hint?'}`,
      };
    }
    default:
      throw ApiError.badRequest('Unknown AI mode.');
  }
}

export async function assist(user: UserDoc, input: AssistInput) {
  if (!MODES_BY_ROLE[user.role].includes(input.mode)) throw ApiError.forbidden('That AI feature is not available for your role.');
  const provider = pickProvider(input.provider);
  const request = await buildRequest(user, input); // data access happens through role-checked services
  const text = await provider.generate(request);
  return { text, provider: { id: provider.id, label: provider.label }, generatedAt: new Date().toISOString(), disclaimer: DISCLAIMER };
}
