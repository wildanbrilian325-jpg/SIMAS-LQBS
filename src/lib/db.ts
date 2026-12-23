import { apiRequest } from './api.ts';
import type { UserRole } from '../types/index.ts';

function stripUndefined(obj: object): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      clean[key] = typeof val === 'string' ? val.trim() : val;
    }
  }
  return clean;
}

export async function listCollection<T extends { id?: string }>(
  colName: string,
  _constraints: unknown[] = [],
  maxItems = 250,
): Promise<T[]> {
  if (colName === 'users') {
    const res = await apiRequest<{ items: T[] }>('/api/admin/users');
    return res.items;
  }
  const res = await apiRequest<{ items: T[] }>(`/api/data/${encodeURIComponent(colName)}?limit=${maxItems}`);
  return res.items;
}

export async function listScopedForRole<T extends { id?: string }>(
  colName: string,
  _role: UserRole,
  _uid: string,
  maxItems = 250,
): Promise<T[]> {
  // Server enforces RBAC & row-level ownership scoping automatically via Bearer session token
  return listCollection<T>(colName, [], maxItems);
}

export async function getDocument<T extends { id?: string }>(
  colName: string,
  id: string,
): Promise<T | null> {
  try {
    const res = await apiRequest<{ item: T }>(`/api/data/${encodeURIComponent(colName)}/${encodeURIComponent(id)}`);
    return res.item;
  } catch {
    return null;
  }
}

export async function createDocument<T extends object>(
  colName: string,
  data: T,
  customId?: string,
): Promise<string> {
  const payload = stripUndefined(data);
  const res = await apiRequest<{ id: string }>(`/api/data/${encodeURIComponent(colName)}`, {
    method: 'POST',
    body: JSON.stringify({ data: payload, customId }),
  });
  return res.id;
}

export async function updateDocument<T extends object>(
  colName: string,
  id: string,
  data: Partial<T>,
): Promise<void> {
  if (colName === 'users') {
    await apiRequest(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(stripUndefined(data)),
    });
    return;
  }
  await apiRequest(`/api/data/${encodeURIComponent(colName)}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(stripUndefined(data)),
  });
}

export async function deleteDocument(colName: string, id: string): Promise<void> {
  if (colName === 'users') {
    await apiRequest(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return;
  }
  await apiRequest(`/api/data/${encodeURIComponent(colName)}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function logActivity(
  actorName: string,
  actorRole: UserRole,
  action: string,
  moduleName: string,
  detail: string,
): Promise<void> {
  if (actorRole === 'pending') return;
  try {
    await apiRequest('/api/data/activity_logs', {
      method: 'POST',
      body: JSON.stringify({
        data: {
          actorName: actorName.slice(0, 120),
          actorRole: actorRole.slice(0, 40),
          action: action.slice(0, 80),
          module: moduleName.slice(0, 60),
          detail: detail.slice(0, 300),
          timestamp: new Date().toISOString(),
        },
      }),
    });
  } catch {
    // Non-blocking audit log fallback
  }
}
