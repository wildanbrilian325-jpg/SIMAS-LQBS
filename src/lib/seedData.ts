import { apiRequest } from './api.ts';

export async function seedDemoDatabase(): Promise<{ totalDocs: number }> {
  const res = await apiRequest<{ totalDocs: number }>('/api/admin/seed-demo', {
    method: 'POST',
  });
  return { totalDocs: res.totalDocs };
}
