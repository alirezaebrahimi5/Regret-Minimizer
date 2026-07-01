import type { Decision, DecisionCategory, DecisionSummary, RecentReflection } from '../types';
import { assertCanCreateDecision } from './plan-limits';
import { computeDecisionProgress } from './decision-logic';
import { computeLocalSimulation } from './simulation';

function notifySync() {
  import('./sync').then(m => m.scheduleSync()).catch(() => {});
}

const INDEX_KEY = 'regret-minimizer:decisions';
const TOMBSTONE_KEY = 'regret-minimizer:tombstones';
const BACKUP_VERSION = 1;
const decisionKey = (id: string) => `regret-minimizer:decision:${id}`;

interface DecisionIndexEntry {
  id: string;
  title: string;
  category: DecisionCategory;
  status: Decision['status'];
  updatedAt: string;
}

function readIndex(): DecisionIndexEntry[] {
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    return raw ? (JSON.parse(raw) as DecisionIndexEntry[]) : [];
  } catch {
    return [];
  }
}

function writeIndex(entries: DecisionIndexEntry[]) {
  localStorage.setItem(INDEX_KEY, JSON.stringify(entries));
}

export function normalizeDecision(decision: Decision): Decision {
  return {
    ...decision,
    status: decision.status ?? 'draft',
    moodEntries: decision.moodEntries ?? [],
    outcomeCheckIns: decision.outcomeCheckIns ?? [],
    predictionSnapshot: decision.predictionSnapshot,
  };
}

export function autoPromoteStatus(decision: Decision): Decision {
  const progress = computeDecisionProgress(decision);
  if (decision.chosenScenarioId && decision.status !== 'archived') {
    return { ...decision, status: 'decided' };
  }
  if (decision.status === 'draft' && progress >= 35) {
    return { ...decision, status: 'active' };
  }
  return decision;
}

function bestRegretScore(decision: Decision): number | null {
  if (decision.criteria.length === 0 || decision.scenarios.length === 0) return null;
  const scores = computeLocalSimulation(decision.criteria, decision.scenarios).regretScores;
  return scores.sort((a, b) => a.regretScore - b.regretScore)[0]?.regretScore ?? null;
}

export function listDecisions(): DecisionSummary[] {
  return readIndex()
    .map(entry => {
      const decision = getDecision(entry.id);
      const chosen = decision?.scenarios.find(s => s.id === decision.chosenScenarioId);
      return {
        id: entry.id,
        title: entry.title,
        category: entry.category,
        status: decision?.status ?? entry.status ?? 'draft',
        updatedAt: entry.updatedAt,
        regretScore: decision ? bestRegretScore(decision) : null,
        progress: decision ? computeDecisionProgress(decision) : 0,
        chosenScenarioName: chosen?.name,
        reviewDate: decision?.reviewDate,
      };
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getDecision(id: string): Decision | null {
  try {
    const raw = localStorage.getItem(decisionKey(id));
    if (!raw) return null;
    return normalizeDecision(JSON.parse(raw) as Decision);
  } catch {
    return null;
  }
}

export function getAllDecisions(): Decision[] {
  return readIndex()
    .map(e => getDecision(e.id))
    .filter((d): d is Decision => d !== null);
}

export function readTombstones(): Record<string, string> {
  try {
    const raw = localStorage.getItem(TOMBSTONE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function addTombstone(id: string) {
  const tombstones = readTombstones();
  tombstones[id] = new Date().toISOString();
  localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(tombstones));
}

export function clearTombstone(id: string) {
  const tombstones = readTombstones();
  delete tombstones[id];
  localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(tombstones));
}

export function saveDecisionImmediate(
  decision: Decision,
  options?: { skipSync?: boolean; preserveTimestamps?: boolean; skipLimitCheck?: boolean },
): Decision {
  const isNew = !readIndex().some(e => e.id === decision.id);
  if (isNew && !options?.skipLimitCheck) {
    assertCanCreateDecision();
  }
  const normalized = autoPromoteStatus(normalizeDecision(decision));
  const updated: Decision = options?.preserveTimestamps
    ? normalized
    : { ...normalized, updatedAt: new Date().toISOString() };
  localStorage.setItem(decisionKey(updated.id), JSON.stringify(updated));

  const index = readIndex().filter(e => e.id !== updated.id);
  index.unshift({
    id: updated.id,
    title: updated.title,
    category: updated.category,
    status: updated.status,
    updatedAt: updated.updatedAt,
  });
  writeIndex(index);
  if (!options?.skipSync) notifySync();
  return updated;
}

export function saveDecision(decision: Decision): Decision {
  return saveDecisionImmediate(decision);
}

export function deleteDecisionLocal(id: string) {
  localStorage.removeItem(decisionKey(id));
  writeIndex(readIndex().filter(e => e.id !== id));
}

export function deleteDecision(id: string) {
  addTombstone(id);
  deleteDecisionLocal(id);
  notifySync();
}

export function duplicateDecision(id: string): Decision | null {
  try {
    assertCanCreateDecision();
  } catch {
    return null;
  }
  const source = getDecision(id);
  if (!source) return null;
  const now = new Date().toISOString();
  const copy: Decision = {
    ...JSON.parse(JSON.stringify(source)),
    id: crypto.randomUUID?.() ?? `dup-${Date.now()}`,
    title: `${source.title} (copy)`,
    status: 'draft',
    chosenScenarioId: undefined,
    decidedAt: undefined,
    createdAt: now,
    updatedAt: now,
  };
  return saveDecisionImmediate(copy);
}

export function archiveDecision(id: string): Decision | null {
  const d = getDecision(id);
  if (!d) return null;
  return saveDecisionImmediate({ ...d, status: 'archived' });
}

export function exportAllDecisionsJson(): void {
  const payload = {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    decisions: getAllDecisions(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `regret-minimizer-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  import('./metrics').then(m => m.markExportBackup()).catch(() => {});
}

export function importDecisionsFromJson(json: string): { imported: number; errors: string[] } {
  const errors: string[] = [];
  let imported = 0;

  try {
    const parsed = JSON.parse(json);

    const decisions: Decision[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.decisions)
        ? parsed.decisions
        : parsed.title || parsed.criteria
          ? [parsed]
          : [];

    if (decisions.length === 0) {
      return { imported: 0, errors: ['No valid decisions found in file.'] };
    }

    for (const raw of decisions) {
      try {
        const d = normalizeDecision(raw as Decision);
        if (!d.id) d.id = crypto.randomUUID?.() ?? `import-${Date.now()}-${imported}`;
        if (!d.createdAt) d.createdAt = new Date().toISOString();
        saveDecisionImmediate(d);
        imported++;
      } catch {
        errors.push(`Skipped invalid decision: ${raw?.title ?? 'unknown'}`);
      }
    }
  } catch {
    return { imported: 0, errors: ['Invalid JSON file.'] };
  }

  return { imported, errors };
}

export function deleteAllDecisions(): number {
  const index = readIndex();
  const now = new Date().toISOString();
  const tombstones = readTombstones();
  index.forEach(e => {
    tombstones[e.id] = now;
    localStorage.removeItem(decisionKey(e.id));
  });
  localStorage.setItem(TOMBSTONE_KEY, JSON.stringify(tombstones));
  writeIndex([]);
  notifySync();
  return index.length;
}

export function getRecentReflections(limit = 5): RecentReflection[] {
  const items: RecentReflection[] = [];

  for (const d of getAllDecisions()) {
    d.moodEntries.forEach(m => {
      items.push({
        decisionId: d.id,
        decisionTitle: d.title,
        type: 'mood',
        preview: m.note.slice(0, 120),
        createdAt: m.createdAt,
      });
    });
    d.outcomeCheckIns.forEach(o => {
      items.push({
        decisionId: d.id,
        decisionTitle: d.title,
        type: 'outcome',
        preview: o.note.slice(0, 120) || `Regret ${o.actualRegret}/100 · Satisfaction ${o.satisfaction}/10`,
        createdAt: o.createdAt,
      });
    });
    if (d.journalEntry.trim()) {
      items.push({
        decisionId: d.id,
        decisionTitle: d.title,
        type: 'journal',
        preview: d.journalEntry.slice(0, 120),
        createdAt: d.updatedAt,
      });
    }
  }

  return items
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);
}

export function getUpcomingReviews(withinDays = 14): DecisionSummary[] {
  const now = Date.now();
  const max = now + withinDays * 86400000;
  return listDecisions().filter(d => {
    if (!d.reviewDate || d.status === 'archived') return false;
    const t = new Date(d.reviewDate).getTime();
    return t >= now - 86400000 && t <= max;
  });
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function migrateLegacyStorage() {
  const legacyKey = 'regret-minimizer-state';
  const legacy = localStorage.getItem(legacyKey);
  if (!legacy) return;

  try {
    const parsed = JSON.parse(legacy);
    if (parsed.title || parsed.criteria) {
      const now = new Date().toISOString();
      saveDecisionImmediate({
        id: crypto.randomUUID?.() ?? `legacy-${Date.now()}`,
        title: parsed.title || 'Imported Decision',
        context: parsed.context || '',
        category: 'Other',
        status: 'active',
        criteria: parsed.criteria || [],
        scenarios: parsed.scenarios || [],
        journalEntry: parsed.journalEntry || '',
        moodEntries: parsed.moodEntries || [],
        outcomeCheckIns: [],
        createdAt: now,
        updatedAt: now,
      });
    }
    localStorage.removeItem(legacyKey);
  } catch {
    localStorage.removeItem(legacyKey);
  }
}

export function cleanScenarioScores(
  scenarios: Decision['scenarios'],
  criteriaIds: string[],
): Decision['scenarios'] {
  const idSet = new Set(criteriaIds);
  return scenarios.map(s => ({
    ...s,
    scores: Object.fromEntries(Object.entries(s.scores).filter(([id]) => idSet.has(id))),
  }));
}
