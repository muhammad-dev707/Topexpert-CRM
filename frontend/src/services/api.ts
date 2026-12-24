// Server bilan aloqa: JSON so'rov, sessiya tugasa — kirish oynasiga
import { store } from './store';

export async function api<T = any>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
  });
  if (r.status === 401 && !url.includes('login') && !url.endsWith('/api/me')) {
    store.user = null;
    location.hash = '#/login';
    throw new Error('401');
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Xatolik');
  return j as T;
}
