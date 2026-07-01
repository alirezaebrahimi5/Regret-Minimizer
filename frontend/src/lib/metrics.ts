import { authHeaders, isAuthenticated } from '@/lib/auth';

const QUEUE_KEY = 'regret-minimizer:metrics-queue';
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export type MetricEventName =
  | 'signup'
  | 'login'
  | 'decision_created'
  | 'decision_committed'
  | 'outcome_logged'
  | 'onboarding_completed'
  | 'export_backup';

export interface MetricEvent {
  name: MetricEventName;
  properties?: Record<string, string | number | boolean>;
  created_at: string;
}

function readQueue(): MetricEvent[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as MetricEvent[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(events: MetricEvent[]) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(events.slice(-200)));
}

export function trackEvent(name: MetricEventName, properties?: MetricEvent['properties']): void {
  const event: MetricEvent = {
    name,
    properties,
    created_at: new Date().toISOString(),
  };
  writeQueue([...readQueue(), event]);
  if (isAuthenticated()) {
    void flushMetrics();
  }
}

export async function flushMetrics(): Promise<void> {
  if (!isAuthenticated()) return;
  const queue = readQueue();
  if (queue.length === 0) return;

  try {
    const response = await fetch(`${API_URL}/api/v1/metrics/events`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ events: queue }),
    });
    if (response.ok) {
      writeQueue([]);
    }
  } catch {
    /* keep queue for retry */
  }
}

export function getLocalMetricCounts(): Record<MetricEventName, number> {
  const counts: Record<string, number> = {};
  for (const e of readQueue()) {
    counts[e.name] = (counts[e.name] ?? 0) + 1;
  }
  return counts as Record<MetricEventName, number>;
}

export interface MetricsSummary {
  signup: number;
  login: number;
  decision_created: number;
  decision_committed: number;
  outcome_logged: number;
  onboarding_completed: number;
  export_backup: number;
  total: number;
}

export async function fetchMetricsSummary(): Promise<MetricsSummary | null> {
  if (!isAuthenticated()) return null;
  try {
    const response = await fetch(`${API_URL}/api/v1/metrics/summary`, { headers: authHeaders() });
    if (!response.ok) return null;
    return response.json();
  } catch {
    return null;
  }
}

export function markExportBackup(): void {
  localStorage.setItem('regret-minimizer:last-export', new Date().toISOString());
  trackEvent('export_backup');
}
