// Auth token is held strictly in JS memory (never stored in localStorage or sessionStorage).
let memoryToken: string | null = null;

export function setAuthToken(token: string | null) {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  needsClaim?: boolean;
  constructor(message: string, status: number, extra?: { needsClaim?: boolean }) {
    super(message);
    this.status = status;
    this.needsClaim = extra?.needsClaim;
  }
}

export async function apiRequest<T = unknown>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (options.body && typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(url, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === 'string' ? data.error : `Permintaan gagal (${res.status})`,
      res.status,
      { needsClaim: Boolean(data.needsClaim) },
    );
  }
  return data as T;
}
