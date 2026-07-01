const TOKEN_KEY = 'regret-minimizer:token';
const USER_KEY = 'regret-minimizer:user';

export interface AuthUser {
  id: string;
  email: string;
  display_name: string;
  plan: string;
  role?: string;
  created_at?: string;
  email_reminders_enabled?: boolean;
}

export interface Session {
  email: string;
  at: number;
  userId?: string;
  token?: string;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  sessionStorage.setItem(
    'regret-minimizer:session',
    JSON.stringify({ email: user.email, at: Date.now(), userId: user.id, token }),
  );
}

export function getSession(): Session | null {
  try {
    const raw = sessionStorage.getItem('regret-minimizer:session');
    if (raw) return JSON.parse(raw) as Session;
    const user = getAuthUser();
    const token = getToken();
    if (user && token) return { email: user.email, at: Date.now(), userId: user.id, token };
    return null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem('regret-minimizer:session');
  import('./encryption').then(m => m.lockEncryption()).catch(() => {});
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

export function isAdmin(): boolean {
  return getAuthUser()?.role === 'admin';
}

export function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
}
