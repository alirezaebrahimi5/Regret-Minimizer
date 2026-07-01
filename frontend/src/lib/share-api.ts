import type { Decision } from '@/types';
import { authHeaders, isAuthenticated } from '@/lib/auth';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export interface ServerShareSummary {
  token: string;
  decision_id: string;
  title: string;
  created_at: string;
  expires_at: string;
  revoked: boolean;
  share_url: string;
}

export interface ServerSharePublic {
  token: string;
  decision_id: string;
  title: string;
  payload: Decision;
  created_at: string;
  expires_at: string;
}

export async function createServerShare(decision: Decision, expiresDays = 30): Promise<ServerShareSummary | null> {
  if (!isAuthenticated()) return null;
  try {
    const res = await fetch(`${API_URL}/api/v1/shares`, {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision_id: decision.id,
        title: decision.title,
        payload: decision,
        expires_days: expiresDays,
      }),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function listServerShares(): Promise<ServerShareSummary[]> {
  if (!isAuthenticated()) return [];
  try {
    const res = await fetch(`${API_URL}/api/v1/shares`, { headers: authHeaders() });
    if (!res.ok) return [];
    const data = await res.json();
    return data.shares ?? [];
  } catch {
    return [];
  }
}

export async function fetchPublicShare(token: string): Promise<ServerSharePublic | null> {
  try {
    const res = await fetch(`${API_URL}/api/v1/shares/${token}`);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function revokeServerShare(token: string): Promise<boolean> {
  if (!isAuthenticated()) return false;
  try {
    const res = await fetch(`${API_URL}/api/v1/shares/${token}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function publicShareUrl(token: string): string {
  return `${window.location.origin}/share/${token}`;
}
