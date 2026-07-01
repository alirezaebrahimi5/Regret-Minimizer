import type { Criterion, Scenario } from '../types';

export type TimelineHorizon = '1y' | '5y' | '10y';

const HORIZON_YEARS: Record<TimelineHorizon, number> = { '1y': 1, '5y': 5, '10y': 10 };

/** Deterministic timeline projection from base regret + factor stability. */
export function buildTimelineData(
  criteria: Criterion[],
  scenarios: Scenario[],
  baseRegretById: Record<string, number>,
  horizon: TimelineHorizon,
): { name: string; satisfaction: number; regret: number }[] {
  const years = HORIZON_YEARS[horizon];
  const avgWeight = criteria.length
    ? criteria.reduce((s, c) => s + c.weight, 0) / criteria.length
    : 3;

  return scenarios.map((scenario, idx) => {
    const baseRegret = baseRegretById[scenario.id] ?? 50;
    const scoreSpread =
      criteria.length > 0
        ? Math.max(...criteria.map(c => scenario.scores[c.id] ?? 5)) -
          Math.min(...criteria.map(c => scenario.scores[c.id] ?? 5))
        : 0;

    // High-spread scenarios = more uncertainty over time; stable scores converge slightly
    const uncertaintyFactor = (scoreSpread / 10) * 0.08 * years;
    const stabilityBonus = avgWeight >= 4 ? -0.03 * years : 0;
    const scenarioBias = (idx % 2 === 0 ? -0.02 : 0.02) * years;

    const regret = Math.round(
      Math.min(100, Math.max(0, baseRegret + uncertaintyFactor * 100 + stabilityBonus * 100 + scenarioBias * 100)),
    );

    return {
      name: scenario.name || `Option ${idx + 1}`,
      satisfaction: 100 - regret,
      regret,
    };
  });
}

export const TIMELINE_HORIZONS: { id: TimelineHorizon; label: string; description: string }[] = [
  { id: '1y', label: '1 Year', description: 'Near-term adjustment period' },
  { id: '5y', label: '5 Years', description: 'Medium-term life trajectory' },
  { id: '10y', label: '10 Years', description: 'Long-term regret horizon' },
];

export const REFLECTION_PROMPTS = [
  'What am I optimizing for — comfort today or growth tomorrow?',
  'If this fails, what is my recovery plan?',
  'What would I tell a close friend in my exact situation?',
  'Which fear is driving me — loss, judgment, or uncertainty?',
  'What does "success" look like in 12 months, not 12 days?',
];
