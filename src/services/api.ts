import { localizeApiMessage } from '../i18n/apiMessages';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const UNAUTHORIZED_EVENT = 'memoire:unauthorized';
const TOKEN_KEY = 'memoire_token';
const USER_KEY = 'memoire_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredUser<T>(): T | null {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    return null;
  }
}

export function saveStoredAuth<T>(token: string, user: T, remember = true): void {
  const target = remember ? localStorage : sessionStorage;
  const other = remember ? sessionStorage : localStorage;

  other.removeItem(TOKEN_KEY);
  other.removeItem(USER_KEY);

  target.setItem(TOKEN_KEY, token);
  target.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredAuth(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

interface ApiErrorPayload {
  message?: string;
  errors?: Array<{ msg?: string; message?: string }>;
}

function extractErrorMessage(json: ApiErrorPayload, status: number): string {
  const language = localStorage.getItem('memoire_language') === 'id' ? 'id' : 'en';
  if (Array.isArray(json?.errors) && json.errors.length > 0) {
    const detailed = json.errors
      .map((err) => err?.msg || err?.message)
      .filter((message): message is string => Boolean(message))
      .map((message) => localizeApiMessage(message, language))
      .join(' • ');
    if (detailed) return detailed;
  }

  return localizeApiMessage(
    json?.message || `Request failed with status ${status}`,
    language
  );
}

export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; message: string; data: T }> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const json = (await response.json().catch(() => ({}))) as ApiErrorPayload & {
    success?: boolean;
    message?: string;
    data?: T;
  };

  if (!response.ok) {
    if (response.status === 401 && !endpoint.startsWith('/auth/')) {
      clearStoredAuth();
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }

    throw new Error(extractErrorMessage(json, response.status));
  }

  return {
    success: Boolean(json.success),
    message: localizeApiMessage(
      json.message || '',
      localStorage.getItem('memoire_language') === 'id' ? 'id' : 'en'
    ),
    data: json.data as T,
  };
}
