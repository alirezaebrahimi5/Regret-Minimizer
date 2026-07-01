import { getAllDecisions } from '@/lib/storage';

const OPT_IN_KEY = 'regret-minimizer:community-opt-in';

export function isCommunityOptIn(): boolean {
  return localStorage.getItem(OPT_IN_KEY) === '1';
}

export function setCommunityOptIn(enabled: boolean): void {
  localStorage.setItem(OPT_IN_KEY, enabled ? '1' : '0');
}

export interface AnonymizedOutcome {
  category: string;
  scenario_label: string;
  predicted_regret: number;
  actual_regret: number;
  delta: number;
  satisfaction: number;
  followed_recommendation: boolean;
  period: string;
}

export function buildAnonymizedOutcomes(): AnonymizedOutcome[] {
  const rows: AnonymizedOutcome[] = [];
  for (const d of getAllDecisions()) {
    const snap = d.predictionSnapshot;
    const checkins = d.outcomeCheckIns ?? [];
    if (!snap || checkins.length === 0) continue;
    const latest = [...checkins].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )[0];
    const delta = Math.abs(snap.predictedRegret - latest.actualRegret);
    rows.push({
      category: d.category,
      scenario_label: snap.chosenScenarioName || 'Unknown path',
      predicted_regret: snap.predictedRegret,
      actual_regret: latest.actualRegret,
      delta: Math.round(delta * 10) / 10,
      satisfaction: latest.satisfaction,
      followed_recommendation: snap.followedRecommendation,
      period: latest.period,
    });
  }
  return rows;
}

export function exportAnonymizedOutcomesJson(): void {
  const payload = {
    version: 1,
    exported_at: new Date().toISOString(),
    opt_in: true,
    outcomes: buildAnonymizedOutcomes(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `regret-minimizer-community-outcomes-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
