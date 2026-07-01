import type { BusinessProfile, PlanTier, UserMemoryEntry, UserProfile } from '@/types';

const PROFILE_KEY = 'regret-minimizer:profile';
const MEMORY_KEY = 'regret-minimizer:memory';
const BUSINESS_KEY = 'regret-minimizer:business';

const DEFAULT_PROFILE: UserProfile = {
  plan: 'free',
  displayName: '',
  riskTolerance: 'medium',
};

const DEFAULT_BUSINESS: BusinessProfile = {
  organizationName: '',
  industry: '',
  teamSize: null,
  strategicThemes: [],
  fiscalQuarter: '',
};

export function getUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as UserProfile) } : { ...DEFAULT_PROFILE };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveUserProfile(profile: UserProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function setPlanTier(plan: PlanTier): UserProfile {
  const next = { ...getUserProfile(), plan };
  saveUserProfile(next);
  return next;
}

export function isPremiumOrAbove(): boolean {
  const plan = getUserProfile().plan;
  return plan === 'premium' || plan === 'business';
}

export function isBusinessPlan(): boolean {
  return getUserProfile().plan === 'business';
}

export function listMemory(): UserMemoryEntry[] {
  try {
    const raw = localStorage.getItem(MEMORY_KEY);
    return raw ? (JSON.parse(raw) as UserMemoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function addMemory(fact: string, category?: string): UserMemoryEntry {
  const entry: UserMemoryEntry = {
    id: crypto.randomUUID(),
    fact: fact.trim(),
    category,
    createdAt: new Date().toISOString(),
  };
  const all = [entry, ...listMemory()].slice(0, 50);
  localStorage.setItem(MEMORY_KEY, JSON.stringify(all));
  return entry;
}

export function removeMemory(id: string): void {
  localStorage.setItem(MEMORY_KEY, JSON.stringify(listMemory().filter(m => m.id !== id)));
}

export function getBusinessProfile(): BusinessProfile {
  try {
    const raw = localStorage.getItem(BUSINESS_KEY);
    return raw ? { ...DEFAULT_BUSINESS, ...(JSON.parse(raw) as BusinessProfile) } : { ...DEFAULT_BUSINESS };
  } catch {
    return { ...DEFAULT_BUSINESS };
  }
}

export function saveBusinessProfile(profile: BusinessProfile): void {
  localStorage.setItem(BUSINESS_KEY, JSON.stringify(profile));
}

export function memoryFacts(): string[] {
  return listMemory().map(m => m.fact);
}
