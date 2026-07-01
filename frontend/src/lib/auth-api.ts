import type { AuthUser } from '@/lib/auth';
import { authHeaders, setAuthSession } from '@/lib/auth';
import { setPlanTier } from '@/lib/profile';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

interface TokenResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export async function registerAccount(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, display_name: displayName }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail ?? 'Registration failed');
  }
  const data = (await response.json()) as TokenResponse;
  setAuthSession(data.access_token, data.user);
  if (data.user.plan === 'free' || data.user.plan === 'premium' || data.user.plan === 'business') {
    setPlanTier(data.user.plan);
  }
  void import('@/lib/plan-limits').then(m => m.syncPlanFromServer());
  const { trackEvent, flushMetrics } = await import('@/lib/metrics');
  trackEvent('signup');
  void flushMetrics();
  return data.user;
}

export async function loginAccount(email: string, password: string): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    throw new Error('Invalid email or password');
  }
  const data = (await response.json()) as TokenResponse;
  setAuthSession(data.access_token, data.user);
  if (data.user.plan === 'free' || data.user.plan === 'premium' || data.user.plan === 'business') {
    setPlanTier(data.user.plan);
  }
  void import('@/lib/plan-limits').then(m => m.syncPlanFromServer());
  const { trackEvent, flushMetrics } = await import('@/lib/metrics');
  trackEvent('login');
  void flushMetrics();
  return data.user;
}

export async function fetchMe(): Promise<AuthUser | null> {
  const response = await fetch(`${API_URL}/api/v1/auth/me`, { headers: authHeaders() });
  if (!response.ok) return null;
  const user = (await response.json()) as AuthUser;
  const raw = localStorage.getItem('regret-minimizer:user');
  if (raw) {
    localStorage.setItem('regret-minimizer:user', JSON.stringify({ ...JSON.parse(raw), ...user }));
  }
  return user;
}
