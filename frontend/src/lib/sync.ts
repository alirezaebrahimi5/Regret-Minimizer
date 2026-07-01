import type { Decision } from '@/types';
import { authHeaders, getToken, isAuthenticated } from '@/lib/auth';
import {
  isEncryptionEnabled,
  isEncryptionUnlocked,
  unwrapDecisionFromSync,
  wrapDecisionForSync,
} from '@/lib/encryption';
import {
  deleteDecisionLocal,
  getAllDecisions,
  getDecision,
  normalizeDecision,
  readTombstones,
  saveDecisionImmediate,
  clearTombstone,
} from '@/lib/storage';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';
const LAST_SYNC_KEY = 'regret-minimizer:last-sync';
const OFFLINE_QUEUE_KEY = 'regret-minimizer:sync-pending';
const CONFLICTS_KEY = 'regret-minimizer:sync-conflicts';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'offline' | 'queued';

export interface SyncConflict {
  decisionId: string;
  title: string;
  localUpdatedAt: string;
  remoteUpdatedAt: string;
  remote: Decision;
}

let statusListeners: Array<(s: SyncStatus) => void> = [];
let conflictListeners: Array<(c: SyncConflict[]) => void> = [];

export function onSyncStatus(listener: (s: SyncStatus) => void): () => void {
  statusListeners.push(listener);
  return () => {
    statusListeners = statusListeners.filter(l => l !== listener);
  };
}

export function onSyncConflicts(listener: (c: SyncConflict[]) => void): () => void {
  listener(getSyncConflicts());
  conflictListeners.push(listener);
  return () => {
    conflictListeners = conflictListeners.filter(l => l !== listener);
  };
}

function setSyncStatus(status: SyncStatus) {
  statusListeners.forEach(l => l(status));
}

function notifyConflicts() {
  const list = getSyncConflicts();
  conflictListeners.forEach(l => l(list));
}

function getLastSync(): string | null {
  return localStorage.getItem(LAST_SYNC_KEY);
}

function setLastSync(iso: string) {
  localStorage.setItem(LAST_SYNC_KEY, iso);
}

function markOfflineQueued() {
  localStorage.setItem(OFFLINE_QUEUE_KEY, '1');
  setSyncStatus('queued');
}

function clearOfflineQueue() {
  localStorage.removeItem(OFFLINE_QUEUE_KEY);
}

export function hasPendingSync(): boolean {
  return localStorage.getItem(OFFLINE_QUEUE_KEY) === '1';
}

function readConflicts(): SyncConflict[] {
  try {
    const raw = localStorage.getItem(CONFLICTS_KEY);
    return raw ? (JSON.parse(raw) as SyncConflict[]) : [];
  } catch {
    return [];
  }
}

function writeConflicts(conflicts: SyncConflict[]) {
  localStorage.setItem(CONFLICTS_KEY, JSON.stringify(conflicts));
  notifyConflicts();
}

export function getSyncConflicts(): SyncConflict[] {
  return readConflicts();
}

function decisionFingerprint(d: Decision): string {
  const { updatedAt: _u, ...rest } = d;
  return JSON.stringify(rest);
}

function detectConflict(local: Decision, remote: Decision): SyncConflict | null {
  if (local.updatedAt === remote.updatedAt) return null;
  if (decisionFingerprint(local) === decisionFingerprint(remote)) return null;
  const localTime = new Date(local.updatedAt).getTime();
  const remoteTime = new Date(remote.updatedAt).getTime();
  const gap = Math.abs(localTime - remoteTime);
  if (gap > 5000 && remoteTime !== localTime) return null;
  return {
    decisionId: local.id,
    title: local.title || remote.title,
    localUpdatedAt: local.updatedAt,
    remoteUpdatedAt: remote.updatedAt,
    remote,
  };
}

function mergeDecision(local: Decision | null, remote: Decision): Decision | null {
  if (!local) return normalizeDecision(remote);
  const conflict = detectConflict(local, remote);
  if (conflict) {
    const existing = readConflicts();
    if (!existing.some(c => c.decisionId === conflict.decisionId)) {
      writeConflicts([...existing, conflict]);
    }
    return local;
  }
  const localTime = new Date(local.updatedAt).getTime();
  const remoteTime = new Date(remote.updatedAt).getTime();
  return remoteTime >= localTime ? normalizeDecision(remote) : local;
}

function tombstonePayload(id: string, updatedAt: string): Decision & { _deleted?: boolean } {
  return {
    id,
    title: '',
    context: '',
    category: 'Other',
    status: 'archived',
    criteria: [],
    scenarios: [],
    journalEntry: '',
    moodEntries: [],
    outcomeCheckIns: [],
    updatedAt,
    createdAt: updatedAt,
    _deleted: true,
  };
}

function decisionsForPush(): Array<Decision & { _deleted?: boolean }> {
  const live = getAllDecisions();
  const tombstones = readTombstones();
  const tombstoneDecisions = Object.entries(tombstones).map(([id, updatedAt]) =>
    tombstonePayload(id, updatedAt),
  );
  return [...live, ...tombstoneDecisions];
}

async function decisionsForPushEncrypted(): Promise<Array<Record<string, unknown>>> {
  const raw = decisionsForPush();
  if (!isEncryptionEnabled() || !isEncryptionUnlocked()) {
    return raw as unknown as Array<Record<string, unknown>>;
  }
  return Promise.all(
    raw.map(d => wrapDecisionForSync(d as unknown as Record<string, unknown>)),
  ) as Promise<Array<Record<string, unknown>>>;
}

export async function pullFromCloud(): Promise<number> {
  if (!isAuthenticated()) return 0;
  setSyncStatus('syncing');
  try {
    const since = getLastSync();
    const url = since
      ? `${API_URL}/api/v1/sync/decisions?since=${encodeURIComponent(since)}`
      : `${API_URL}/api/v1/sync/decisions`;
    const response = await fetch(url, { headers: authHeaders() });
    if (!response.ok) throw new Error('Pull failed');
    const data = await response.json();
    let merged = 0;
    for (const raw of data.decisions as Array<Decision & { _sync?: { deleted?: boolean; decision_id?: string } }>) {
      const syncMeta = raw._sync;
      const decisionId = syncMeta?.decision_id ?? raw.id;
      if (syncMeta?.deleted) {
        deleteDecisionLocal(decisionId);
        clearTombstone(decisionId);
        merged++;
        continue;
      }
      const { _sync: _s, ...decision } = raw;
      let parsed = decision as Decision;
      if (isEncryptionEnabled()) {
        const decrypted = await unwrapDecisionFromSync(decision as Record<string, unknown>);
        if (!decrypted) continue;
        parsed = decrypted as unknown as Decision;
      }
      const local = getDecision(parsed.id);
      const next = mergeDecision(local, parsed);
      if (!next) continue;
      if (!local || next.updatedAt !== local.updatedAt) {
        saveDecisionImmediate(next, { skipSync: true, preserveTimestamps: true });
        merged++;
      }
    }
    setLastSync(data.server_time);
    setSyncStatus(readConflicts().length ? 'error' : 'synced');
    return merged;
  } catch {
    markOfflineQueued();
    return 0;
  }
}

export async function pushToCloud(): Promise<boolean> {
  if (!isAuthenticated()) {
    setSyncStatus('offline');
    return false;
  }
  if (isEncryptionEnabled() && !isEncryptionUnlocked()) {
    setSyncStatus('error');
    return false;
  }
  setSyncStatus('syncing');
  try {
    const decisions = await decisionsForPushEncrypted();
    const response = await fetch(`${API_URL}/api/v1/sync/decisions`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ decisions }),
    });
    if (!response.ok) {
      if (response.status === 403) {
        const err = await response.json().catch(() => ({}));
        const detail = typeof err.detail === 'string' ? err.detail : 'Plan limit reached';
        localStorage.setItem('regret-minimizer:plan-limit-error', detail);
      }
      throw new Error('Push failed');
    }
    for (const id of Object.keys(readTombstones())) {
      clearTombstone(id);
    }
    setLastSync(new Date().toISOString());
    clearOfflineQueue();
    setSyncStatus(readConflicts().length ? 'error' : 'synced');
    return true;
  } catch {
    markOfflineQueued();
    return false;
  }
}

export async function fullSync(): Promise<void> {
  if (!getToken()) {
    setSyncStatus('offline');
    return;
  }
  await pushToCloud();
  await pullFromCloud();
  const { flushMetrics } = await import('@/lib/metrics');
  await flushMetrics();
  await submitCommunityOutcomesIfOptIn();
  await processRemindersIfAuthenticated();
  await syncPlanFromServerIfAuthenticated();
}

async function syncPlanFromServerIfAuthenticated(): Promise<void> {
  const { syncPlanFromServer } = await import('@/lib/plan-limits');
  await syncPlanFromServer();
}

async function processRemindersIfAuthenticated(): Promise<void> {
  const { processReminders } = await import('@/lib/reminders-api');
  await processReminders();
}

async function submitCommunityOutcomesIfOptIn(): Promise<void> {
  const { isCommunityOptIn, buildAnonymizedOutcomes } = await import('@/lib/community-export');
  const { submitCommunityOutcomes } = await import('@/lib/community-api');
  if (!isCommunityOptIn()) return;
  const outcomes = buildAnonymizedOutcomes();
  if (outcomes.length === 0) return;
  await submitCommunityOutcomes(outcomes);
}

export async function resolveSyncConflict(
  decisionId: string,
  choice: 'local' | 'remote',
): Promise<void> {
  const conflicts = readConflicts();
  const conflict = conflicts.find(c => c.decisionId === decisionId);
  if (!conflict) return;

  if (choice === 'remote') {
    saveDecisionImmediate(conflict.remote, { skipSync: true, preserveTimestamps: true });
  } else {
    const local = getDecision(decisionId);
    if (local) saveDecisionImmediate(local);
  }
  writeConflicts(conflicts.filter(c => c.decisionId !== decisionId));
  await fullSync();
}

export function scheduleSync(delayMs = 800): void {
  if (!isAuthenticated()) return;
  window.clearTimeout((scheduleSync as unknown as { _t?: number })._t);
  (scheduleSync as unknown as { _t?: number })._t = window.setTimeout(() => {
    void fullSync();
  }, delayMs);
}

export interface OutcomeSummary {
  decisions_with_outcomes: number;
  total_committed: number;
  average_prediction_error: number | null;
  accuracy_score: number | null;
  items: Array<{
    decision_id: string;
    title: string;
    predicted_regret: number;
    actual_regret: number;
    delta: number;
    satisfaction: number;
    check_in_at: string;
    followed_recommendation: boolean;
  }>;
}

export async function fetchOutcomeSummary(): Promise<OutcomeSummary | null> {
  if (!isAuthenticated() || isEncryptionEnabled()) return computeLocalOutcomeSummary();
  try {
    const response = await fetch(`${API_URL}/api/v1/outcomes/summary`, { headers: authHeaders() });
    if (!response.ok) return computeLocalOutcomeSummary();
    return response.json();
  } catch {
    return computeLocalOutcomeSummary();
  }
}

export function computeLocalOutcomeSummary(): OutcomeSummary {
  const decisions = getAllDecisions();
  const items: OutcomeSummary['items'] = [];
  const deltas: number[] = [];

  for (const d of decisions) {
    const snap = d.predictionSnapshot;
    const checkins = d.outcomeCheckIns ?? [];
    if (!snap || checkins.length === 0) continue;
    const latest = [...checkins].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )[0];
    const delta = Math.abs(snap.predictedRegret - latest.actualRegret);
    deltas.push(delta);
    items.push({
      decision_id: d.id,
      title: d.title,
      predicted_regret: snap.predictedRegret,
      actual_regret: latest.actualRegret,
      delta: Math.round(delta * 10) / 10,
      satisfaction: latest.satisfaction,
      check_in_at: latest.createdAt,
      followed_recommendation: snap.followedRecommendation,
    });
  }

  const avg = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : null;
  return {
    decisions_with_outcomes: items.length,
    total_committed: decisions.filter(d => d.predictionSnapshot).length,
    average_prediction_error: avg !== null ? Math.round(avg * 10) / 10 : null,
    accuracy_score: avg !== null ? Math.max(0, Math.min(100, Math.round(100 - avg))) : null,
    items: items.sort((a, b) => b.check_in_at.localeCompare(a.check_in_at)),
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (hasPendingSync() && isAuthenticated()) {
      void fullSync();
    }
  });
}
