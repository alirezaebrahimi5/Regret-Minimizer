import type { InitiativePriority, InitiativeStatus, StrategicInitiative } from '@/types';

const INITIATIVES_KEY = 'regret-minimizer:initiatives';

export function listInitiatives(): StrategicInitiative[] {
  try {
    const raw = localStorage.getItem(INITIATIVES_KEY);
    return raw ? (JSON.parse(raw) as StrategicInitiative[]) : [];
  } catch {
    return [];
  }
}

function writeInitiatives(items: StrategicInitiative[]) {
  localStorage.setItem(INITIATIVES_KEY, JSON.stringify(items));
}

export function saveInitiative(initiative: StrategicInitiative): StrategicInitiative {
  const updated = { ...initiative, updatedAt: new Date().toISOString() };
  const all = listInitiatives().filter(i => i.id !== updated.id);
  all.unshift(updated);
  writeInitiatives(all);
  return updated;
}

export function createInitiative(input: {
  title: string;
  description: string;
  impact: number;
  effort: number;
  priority?: InitiativePriority;
  linkedDecisionId?: string;
}): StrategicInitiative {
  const now = new Date().toISOString();
  const initiative: StrategicInitiative = {
    id: crypto.randomUUID(),
    title: input.title,
    description: input.description,
    impact: Math.min(10, Math.max(1, input.impact)),
    effort: Math.min(10, Math.max(1, input.effort)),
    priority: input.priority ?? 'next',
    linkedDecisionId: input.linkedDecisionId,
    status: 'evaluating',
    createdAt: now,
    updatedAt: now,
  };
  return saveInitiative(initiative);
}

export function updateInitiative(id: string, patch: Partial<StrategicInitiative>): StrategicInitiative | null {
  const existing = listInitiatives().find(i => i.id === id);
  if (!existing) return null;
  return saveInitiative({ ...existing, ...patch, id });
}

export function deleteInitiative(id: string): void {
  writeInitiatives(listInitiatives().filter(i => i.id !== id));
}

export function linkInitiativeToDecision(initiativeId: string, decisionId: string): void {
  updateInitiative(initiativeId, { linkedDecisionId: decisionId, status: 'active' as InitiativeStatus });
}

export function initiativesByPriority(priority: InitiativePriority): StrategicInitiative[] {
  return listInitiatives().filter(i => i.priority === priority);
}

export function portfolioScore(initiative: StrategicInitiative): number {
  return initiative.impact * 2 - initiative.effort;
}
