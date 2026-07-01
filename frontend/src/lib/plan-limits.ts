import { listDecisions } from '@/lib/storage';
import { getUserProfile, isPremiumOrAbove } from '@/lib/profile';
import { authHeaders, isAuthenticated } from '@/lib/auth';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export const FREE_DECISION_LIMIT = 3;

export interface PlanLimits {
  plan: string;
  decision_count: number;
  decision_limit: number | null;
  can_create: boolean;
}

export function countLocalDecisions(): number {
  return listDecisions().length;
}

export function canCreateDecisionLocal(): boolean {
  if (isPremiumOrAbove()) return true;
  return countLocalDecisions() < FREE_DECISION_LIMIT;
}

export function planLimitMessage(): string {
  const profile = getUserProfile();
  if (profile.plan !== 'free') return '';
  const count = countLocalDecisions();
  return `${count}/${FREE_DECISION_LIMIT} decision workspaces used on Free`;
}

export class PlanLimitError extends Error {
  constructor(message = 'Free plan is limited to 3 decision workspaces. Upgrade to Premium for unlimited.') {
    super(message);
    this.name = 'PlanLimitError';
  }
}

export function assertCanCreateDecision(): void {
  if (!canCreateDecisionLocal()) {
    throw new PlanLimitError();
  }
}

export async function fetchPlanLimits(): Promise<PlanLimits | null> {
  if (!isAuthenticated()) return null;
  try {
    const res = await fetch(`${API_URL}/api/v1/billing/limits`, { headers: authHeaders() });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function syncPlanFromServer(): Promise<void> {
  const limits = await fetchPlanLimits();
  if (!limits) return;
  const { setPlanTier } = await import('@/lib/profile');
  if (limits.plan === 'free' || limits.plan === 'premium' || limits.plan === 'business') {
    setPlanTier(limits.plan);
  }
}
