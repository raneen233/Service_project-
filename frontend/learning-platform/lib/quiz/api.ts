export type Role = 'student' | 'instructor' | 'admin';
export type User = { id: string; role: Role; token?: string; name?: string };

export const isTeacher = (u: User | null) => !!u && u.role !== 'student';

// The JWT from the Authentication Service; the services verify it themselves.
export const authHeaders = (user: User): Record<string, string> =>
  user.token ? { Authorization: `Bearer ${user.token}` } : {};

export async function api<T = any>(
  service: 'quiz' | 'assignment',
  path: string,
  user: User,
  opts: { method?: string; body?: any } = {},
): Promise<T> {
  const res = await fetch(`/api/${service}${path}`, {
    method: opts.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...authHeaders(user) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data?.message;
    throw new Error(Array.isArray(msg) ? msg.join(', ') : msg || `Request failed (${res.status})`);
  }
  return data as T;
}
