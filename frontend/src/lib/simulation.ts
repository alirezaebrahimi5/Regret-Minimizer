import type { Criterion, Scenario, SimulationResult } from '../types';
import { runSimulationApi } from './api';

export function computeLocalSimulation(
  criteria: Criterion[],
  scenarios: Scenario[],
): SimulationResult {
  if (criteria.length === 0 || scenarios.length === 0) {
    return {
      regretScores: [],
      bestOptionId: null,
      sensitivity: [],
      tradeOffs: [],
      monteCarloData: {},
      runs: 0,
      source: 'local',
    };
  }

  const maxTotal = criteria.reduce((sum, c) => sum + 10 * c.weight, 0);

  const regretScores = scenarios.map(scenario => {
    const rawTotal = criteria.reduce(
      (sum, c) => sum + (scenario.scores[c.id] ?? 5) * c.weight,
      0,
    );
    const regretScore =
      maxTotal > 0 ? Math.max(0, Math.round(100 - (rawTotal / maxTotal) * 100)) : 100;
    return {
      id: scenario.id,
      name: scenario.name || 'Unnamed Option',
      regretScore,
      rawTotal,
    };
  });

  regretScores.sort((a, b) => a.regretScore - b.regretScore);
  const best = regretScores[0];
  const bestScenario = scenarios.find(s => s.id === best.id)!;

  const sensitivity = criteria
    .map(c => {
      const scores = scenarios.map(s => s.scores[c.id] ?? 5);
      const spread = Math.max(...scores) - Math.min(...scores);
      const maxIdx = scores.indexOf(Math.max(...scores));
      const minIdx = scores.indexOf(Math.min(...scores));
      return {
        name: c.name || 'Unnamed',
        impact: spread * c.weight,
        weight: c.weight,
        maxOption: scenarios[maxIdx]?.name || '',
        minOption: scenarios[minIdx]?.name || '',
      };
    })
    .sort((a, b) => b.impact - a.impact);

  const tradeOffs = scenarios
    .filter(s => s.id !== best.id)
    .map(s => {
      const gains: { factor: string; diff: number }[] = [];
      const losses: { factor: string; diff: number }[] = [];
      criteria.forEach(c => {
        const diff = ((s.scores[c.id] ?? 5) - (bestScenario.scores[c.id] ?? 5)) * c.weight;
        if (diff > 0.5) gains.push({ factor: c.name, diff });
        else if (diff < -0.5) losses.push({ factor: c.name, diff: Math.abs(diff) });
      });
      return {
        name: s.name || s.id,
        gains: gains.sort((a, b) => b.diff - a.diff),
        losses: losses.sort((a, b) => b.diff - a.diff),
      };
    });

  const monteCarloData: Record<string, { score: number; density: number }[]> = {};
  scenarios.forEach((s, idx) => {
    const mean = regretScores.find(r => r.id === s.id)?.regretScore ?? 50;
    const variance = 10 + idx * 2;
    const points: { score: number; density: number }[] = [];
    for (let i = 0; i <= 100; i += 2) {
      const prob = Math.exp(-Math.pow(i - mean, 2) / (2 * Math.pow(variance, 2)));
      points.push({ score: i, density: parseFloat((prob * 100).toFixed(2)) });
    }
    monteCarloData[s.id] = points;
  });

  return {
    regretScores,
    bestOptionId: best.id,
    sensitivity,
    tradeOffs,
    monteCarloData,
    runs: 0,
    source: 'local',
  };
}

export async function runSimulation(
  criteria: Criterion[],
  scenarios: Scenario[],
  runs = 2000,
): Promise<SimulationResult> {
  try {
    return await runSimulationApi(criteria, scenarios, runs);
  } catch {
    return computeLocalSimulation(criteria, scenarios);
  }
}
