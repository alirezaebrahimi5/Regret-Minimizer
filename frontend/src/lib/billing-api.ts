import type { PlanTier } from '@/types';
import { setPlanTier } from '@/lib/profile';
import { authHeaders, getAuthUser, isAuthenticated } from '@/lib/auth';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';
const BILLING_KEY = 'regret-minimizer:billing';

export interface CheckoutResult {
  checkout_url: string | null;
  session_id: string;
  mode: 'demo' | 'stripe' | 'mock';
  message?: string;
}

export function getBillingRecord(): { plan: PlanTier; sessionId?: string; upgradedAt?: string } {
  try {
    const raw = localStorage.getItem(BILLING_KEY);
    return raw ? JSON.parse(raw) : { plan: 'free' as PlanTier };
  } catch {
    return { plan: 'free' };
  }
}

export function applyCheckoutSuccess(plan: PlanTier, sessionId?: string): void {
  setPlanTier(plan);
  localStorage.setItem(
    BILLING_KEY,
    JSON.stringify({ plan, sessionId, upgradedAt: new Date().toISOString() }),
  );
}

export async function startCheckout(plan: 'premium' | 'business', email = ''): Promise<CheckoutResult> {
  const user = getAuthUser();
  const response = await fetch(`${API_URL}/api/v1/billing/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      plan,
      customer_email: email || user?.email || '',
      user_id: user?.id,
    }),
  });
  if (!response.ok) throw new Error(`Checkout failed: ${response.status}`);
  return response.json();
}

export async function confirmCheckoutPlan(plan: PlanTier, sessionId?: string): Promise<void> {
  if (!isAuthenticated()) {
    applyCheckoutSuccess(plan, sessionId);
    return;
  }
  const response = await fetch(`${API_URL}/api/v1/billing/confirm-checkout`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ plan, session_id: sessionId ?? '' }),
  });
  if (response.ok) {
    const data = await response.json();
    const serverPlan = data.user?.plan as PlanTier | undefined;
    applyCheckoutSuccess(serverPlan ?? plan, sessionId);
    return;
  }
  applyCheckoutSuccess(plan, sessionId);
}

export function handleCheckoutReturn(search: URLSearchParams): PlanTier | null {
  const checkout = search.get('checkout');
  const plan = search.get('plan') as PlanTier | null;
  if (checkout === 'success' || checkout === 'demo') {
    if (plan === 'premium' || plan === 'business') {
      void confirmCheckoutPlan(plan, search.get('session') ?? undefined);
      return plan;
    }
  }
  return null;
}
