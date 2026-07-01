import { authHeaders } from '@/lib/auth';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export interface AdminOverview {
  total_users: number;
  total_admins: number;
  total_decisions: number;
  total_deleted_decisions: number;
  total_events: number;
  users_last_7_days: number;
  events_last_7_days: number;
  plan_breakdown: Record<string, number>;
  event_breakdown: Record<string, number>;
}

export interface AdminDailyMetric {
  date: string;
  signups: number;
  events: number;
}

export interface AdminUserRow {
  id: string;
  email: string;
  display_name: string;
  plan: string;
  role: string;
  created_at: string;
  decision_count: number;
  event_count: number;
}

export interface AdminEventRow {
  id: number;
  user_id: string;
  user_email: string;
  event_name: string;
  properties: Record<string, unknown>;
  created_at: string;
}

export interface AdminSystemInfo {
  dev_mode: boolean;
  app_name: string;
  database_url: string;
  admin_emails_configured: number;
}

async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { ...authHeaders(), ...(init?.headers ?? {}) },
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail ?? `Admin API error ${response.status}`);
  }
  return response.json();
}

export function fetchAdminOverview(): Promise<AdminOverview> {
  return adminFetch('/api/v1/admin/analytics/overview');
}

export function fetchAdminDaily(days = 14): Promise<AdminDailyMetric[]> {
  return adminFetch(`/api/v1/admin/analytics/daily?days=${days}`);
}

export function fetchAdminUsers(page = 1, search = ''): Promise<{
  users: AdminUserRow[];
  total: number;
  page: number;
  limit: number;
}> {
  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (search) params.set('search', search);
  return adminFetch(`/api/v1/admin/users?${params}`);
}

export function updateAdminUser(
  userId: string,
  patch: { plan?: string; role?: string; display_name?: string },
): Promise<{ user: AdminUserRow }> {
  return adminFetch(`/api/v1/admin/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteAdminUser(userId: string): Promise<{ status: string }> {
  return adminFetch(`/api/v1/admin/users/${userId}`, { method: 'DELETE' });
}

export function fetchAdminEvents(limit = 50): Promise<{ events: AdminEventRow[]; total: number }> {
  return adminFetch(`/api/v1/admin/events?limit=${limit}`);
}

export function fetchAdminSystem(): Promise<AdminSystemInfo> {
  return adminFetch('/api/v1/admin/system');
}
