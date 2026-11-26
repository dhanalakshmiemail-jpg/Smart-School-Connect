import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { postJson } from './http';
import type { AiProvider } from './types';

const gemini: AiProvider = {
  id: 'gemini',
  label: 'Google Gemini',
  isConfigured: () => Boolean(env.GEMINI_API_KEY),
  async generate({ system, prompt }) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`;
    const data = await postJson('Gemini', url, { 'x-goog-api-key': env.GEMINI_API_KEY }, {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 800 },
    });
    const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('').trim();
    if (!text) throw new ApiError(502, 'Gemini returned an empty answer. Try again.', 'AI_UNAVAILABLE');
    return text;
  },
};

// NVIDIA's hosted API is OpenAI-compatible.
const nemotron: AiProvider = {
  id: 'nemotron',
  label: 'NVIDIA Nemotron',
  isConfigured: () => Boolean(env.NVIDIA_API_KEY),
  async generate({ system, prompt }) {
    const data = await postJson('NVIDIA Nemotron', 'https://integrate.api.nvidia.com/v1/chat/completions', { Authorization: `Bearer ${env.NVIDIA_API_KEY}` }, {
      model: env.NVIDIA_MODEL,
      messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }],
      temperature: 0.4,
      max_tokens: 800,
    });
    const raw: string = data?.choices?.[0]?.message?.content ?? '';
    const text = raw.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    if (!text) throw new ApiError(502, 'NVIDIA Nemotron returned an empty answer. Try again.', 'AI_UNAVAILABLE');
    return text;
  },
};

export const providers: AiProvider[] = [gemini, nemotron];
