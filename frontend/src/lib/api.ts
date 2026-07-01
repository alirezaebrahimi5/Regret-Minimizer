import type { Criterion, Scenario, SimulationResult } from '../types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export async function runSimulationApi(
  criteria: Criterion[],
  scenarios: Scenario[],
  runs = 2000,
): Promise<SimulationResult> {
  const response = await fetch(`${API_URL}/api/v1/simulations/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ criteria, scenarios, runs }),
  });

  if (!response.ok) {
    throw new Error(`Simulation API failed: ${response.status}`);
  }

  const data = await response.json();

  const monteCarloData: Record<string, { score: number; density: number }[]> = {};
  for (const [scenarioId, points] of Object.entries(data.distribution ?? {})) {
    monteCarloData[scenarioId] = (points as { score: number; density: number }[]).map(p => ({
      score: p.score,
      density: p.density,
    }));
  }

  return {
    regretScores: data.regret_scores.map(
      (r: {
        id: string;
        name: string;
        regret_score: number;
        raw_total: number;
        mean_regret: number;
        p10: number;
        p50: number;
        p90: number;
      }) => ({
        id: r.id,
        name: r.name,
        regretScore: r.regret_score,
        rawTotal: r.raw_total,
        meanRegret: r.mean_regret,
        p10: r.p10,
        p50: r.p50,
        p90: r.p90,
      }),
    ),
    bestOptionId: data.best_option_id,
    sensitivity: data.sensitivity.map(
      (s: { name: string; impact: number; weight: number; max_option: string; min_option: string }) => ({
        name: s.name,
        impact: s.impact,
        weight: s.weight,
        maxOption: s.max_option,
        minOption: s.min_option,
      }),
    ),
    tradeOffs: data.trade_offs.map(
      (t: { name: string; gains: { factor: string; diff: number }[]; losses: { factor: string; diff: number }[] }) => ({
        name: t.name,
        gains: t.gains,
        losses: t.losses,
      }),
    ),
    monteCarloData,
    runs: data.runs,
    source: 'api',
  };
}

export interface HealthInfo {
  online: boolean;
  devMode: boolean;
}

export async function fetchApiHealth(): Promise<HealthInfo> {
  try {
    const response = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return { online: false, devMode: false };
    const data = await response.json();
    return {
      online: true,
      devMode: Boolean(data.dev_mode),
    };
  } catch {
    return { online: false, devMode: import.meta.env.VITE_DEV_MODE === 'true' };
  }
}

export async function checkApiHealth(): Promise<boolean> {
  return (await fetchApiHealth()).online;
}
