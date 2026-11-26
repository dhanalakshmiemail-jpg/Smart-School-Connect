import { ApiError } from '../../utils/ApiError';

// Provider errors are logged on the server and replaced with friendly messages.
export async function postJson(label: string, url: string, headers: Record<string, string>, body: unknown): Promise<any> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (e) {
    console.error(`[ai:${label}] network error`, (e as Error).name);
    const timeout = (e as Error).name === 'TimeoutError';
    throw new ApiError(504, timeout ? `${label} took too long to answer. Please try again.` : `Could not reach ${label}. Please try again.`, 'AI_UNAVAILABLE');
  }
  if (res.status === 429) throw new ApiError(429, `${label} is busy right now. Wait a moment and try again.`, 'AI_RATE_LIMITED');
  if (!res.ok) {
    console.error(`[ai:${label}] HTTP ${res.status}`);
    if (res.status === 401 || res.status === 403) {
      throw new ApiError(502, `${label} rejected the server's API key. Ask the administrator to check it.`, 'AI_UNAVAILABLE');
    }
    throw new ApiError(502, `${label} could not complete the request.`, 'AI_UNAVAILABLE');
  }
  return res.json();
}
