import { authHeaders, isAuthenticated } from '@/lib/auth';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export interface ReminderProcessResult {
  sent: number;
  skipped: number;
  due_count: number;
}

export async function processReminders(): Promise<ReminderProcessResult | null> {
  if (!isAuthenticated()) return null;
  try {
    const res = await fetch(`${API_URL}/api/v1/reminders/process`, {
      method: 'POST',
      headers: authHeaders(),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function updateEmailReminders(enabled: boolean): Promise<boolean> {
  if (!isAuthenticated()) return false;
  try {
    const res = await fetch(`${API_URL}/api/v1/auth/preferences`, {
      method: 'PATCH',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ email_reminders_enabled: enabled }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
