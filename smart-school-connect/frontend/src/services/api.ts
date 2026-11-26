// One central API client using the native Fetch API.
// The session lives in an HTTP-only cookie, so we never touch tokens in JavaScript.
const BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export class ApiClientError extends Error {
  constructor(
    public status: number,
    message: string,
    public code: string = 'ERROR',
    public details?: Record<string, string[]>
  ) {
    super(message);
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

async function request<T>(method: Method, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      credentials: 'include', // send the session cookie
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiClientError(0, 'Cannot reach the server. Check your connection and that the backend is running.', 'NETWORK');
  }

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* empty or non-JSON response */
  }

  if (!res.ok || json?.ok === false) {
    const err = json?.error;
    if (res.status === 401 && err?.code === 'SESSION_EXPIRED') window.dispatchEvent(new Event('ssc:session-expired'));
    throw new ApiClientError(res.status, err?.message ?? 'Something went wrong. Please try again.', err?.code, err?.details);
  }
  return json.data as T;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, undefined, signal),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body ?? {}),
  delete: <T>(path: string) => request<T>('DELETE', path),
};

export const errorMessage = (e: unknown) =>
  e instanceof ApiClientError ? e.message : e instanceof Error ? e.message : 'Something went wrong. Please try again.';
