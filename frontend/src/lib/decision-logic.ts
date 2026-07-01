import type { Decision, PredictionSnapshot, Scenario, SimulationResult } from '../types';

export const MIN_SCENARIOS = 2;
export const MAX_SCENARIOS = 6;

export function computeDecisionProgress(decision: Decision): number {
  let score = 0;
  if (decision.title.trim() && decision.title !== 'Untitled Decision') score += 15;
  if (decision.context.trim().length > 20) score += 15;
  if (decision.criteria.length >= 3 && decision.criteria.every(c => c.name.trim())) score += 20;
  if (decision.scenarios.length >= MIN_SCENARIOS && decision.scenarios.every(s => s.name.trim())) score += 25;
  if (decision.journalEntry.trim().length > 50) score += 15;
  if (decision.moodEntries.length > 0) score += 10;
  return Math.min(100, score);
}

export function validateScenarios(scenarios: Scenario[]): string | null {
  if (scenarios.length < MIN_SCENARIOS) {
    return `Add at least ${MIN_SCENARIOS} scenarios to compare paths meaningfully.`;
  }
  if (scenarios.length > MAX_SCENARIOS) {
    return `Maximum ${MAX_SCENARIOS} scenarios per decision.`;
  }
  return null;
}

export function generateInsights(
  _decision: Decision,
  result: SimulationResult,
): { rationale: string; prompts: string[] } {
  const best = result.regretScores[0];
  if (!best) {
    return {
      rationale: 'Complete your factors and scenario ratings to generate a personalized recommendation.',
      prompts: [
        'What decision are you actually trying to make?',
        'What would you regret more — action or inaction?',
      ],
    };
  }

  const topSensitivity = result.sensitivity[0];
  const tradeOff = result.tradeOffs[0];

  let rationale = `"${best.name}" projects the lowest regret (${best.regretScore}/100) given your weighted factors. `;
  if (topSensitivity && topSensitivity.impact > 0) {
    rationale += `Your outcome is most sensitive to ${topSensitivity.name} — small changes there will shift your long-term satisfaction the most. `;
  }
  if (tradeOff && tradeOff.losses.length > 0) {
    rationale += `Choosing alternatives means sacrificing ${tradeOff.losses.slice(0, 2).map(l => l.factor).join(' and ')}.`;
  }

  const prompts = [
    `If you choose "${best.name}", what is the worst realistic outcome — and can you live with it?`,
    'What would your future self thank you for deciding today?',
    topSensitivity
      ? `What concrete steps reduce uncertainty around "${topSensitivity.name}"?`
      : 'What evidence would change your mind about the recommended path?',
    'Who could you talk to this week to stress-test this decision?',
  ];

  return { rationale, prompts };
}

export function buildPredictionSnapshot(
  decision: Decision,
  simulation: SimulationResult,
  chosenScenarioId: string,
): PredictionSnapshot {
  const chosen = simulation.regretScores.find(r => r.id === chosenScenarioId);
  const best = simulation.regretScores[0];
  const chosenScenario = decision.scenarios.find(s => s.id === chosenScenarioId);
  return {
    committedAt: new Date().toISOString(),
    chosenScenarioId,
    chosenScenarioName: chosenScenario?.name || chosen?.name || 'Unknown',
    predictedRegret: chosen?.regretScore ?? 50,
    bestScenarioId: best?.id ?? chosenScenarioId,
    bestScenarioName: best?.name ?? chosenScenario?.name ?? 'Unknown',
    bestPredictedRegret: best?.regretScore ?? chosen?.regretScore ?? 50,
    followedRecommendation: chosenScenarioId === best?.id,
  };
}

export function generateMitigations(
  decision: Decision,
  result: SimulationResult,
): { scenarioId: string; scenarioName: string; items: string[] }[] {
  const topFactors = result.sensitivity.filter(s => s.impact > 0).slice(0, 3);

  return decision.scenarios.map(scenario => {
    const regret = result.regretScores.find(r => r.id === scenario.id);
    const items: string[] = [];

    if (regret && regret.regretScore > 45) {
      items.push('Set a 90-day review checkpoint to reassess before committing long-term.');
      items.push('Define a stop-loss trigger — conditions that would make you pivot.');
    }

    topFactors.forEach(f => {
      items.push(`Build a contingency plan for "${f.name}" — the highest-impact variable in your model.`);
    });

    if (decision.category === 'Finance') {
      items.push('Maintain 6–12 months runway before irreversible financial commitments.');
    } else if (decision.category === 'Career') {
      items.push('Run informational interviews with people 2–3 years ahead on this path.');
    } else if (decision.category === 'Relocation') {
      items.push('Take an extended visit (2–4 weeks) before permanent relocation.');
    }

    if (items.length === 0) {
      items.push('Document your assumptions now — revisit in 6 months against actual outcomes.');
    }

    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name || 'Unnamed',
      items: items.slice(0, 4),
    };
  });
}

export function exportDecisionJson(decision: Decision): void {
  const blob = new Blob([JSON.stringify(decision, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `regret-minimizer-${decision.id.slice(0, 8)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
