const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const UNAUTHORIZED_EVENT = 'memoire:unauthorized';

function extractErrorMessage(json: any, status: number): string {
  if (Array.isArray(json?.errors) && json.errors.length > 0) {
    const detailed = json.errors
      .map((err: any) => err?.msg || err?.message)
      .filter(Boolean)
      .join(' • ');
    if (detailed) return detailed;
  }

  return json?.message || `Request failed with status ${status}`;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; message: string; data: T }> {
  const token = localStorage.getItem('memoire_token');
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

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !endpoint.startsWith('/auth/')) {
      localStorage.removeItem('memoire_token');
      localStorage.removeItem('memoire_user');
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }

    throw new Error(extractErrorMessage(json, response.status));
  }

  return json;
}
