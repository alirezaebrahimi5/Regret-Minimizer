import { getAllDecisions } from '@/lib/storage';
import type { DecisionCategory } from '@/types';

const HELPED_DELTA_THRESHOLD = 15;

export interface PortfolioInsights {
  totalDecisions: number;
  totalCommitted: number;
  withOutcomes: number;
  modelHelpedCount: number;
  followedRecommendationCount: number;
  followedAndHelpedCount: number;
  avgSatisfactionWhenFollowed: number | null;
  accuracyScore: number | null;
  byCategory: Record<string, { committed: number; helped: number; withOutcomes: number }>;
  recentWins: Array<{ id: string; title: string; delta: number; satisfaction: number }>;
  headline: string;
}

export function computePortfolioInsights(): PortfolioInsights {
  const decisions = getAllDecisions();
  let totalCommitted = 0;
  let withOutcomes = 0;
  let modelHelpedCount = 0;
  let followedRecommendationCount = 0;
  let followedAndHelpedCount = 0;
  const satisfactionFollowed: number[] = [];
  const deltas: number[] = [];
  const byCategory: PortfolioInsights['byCategory'] = {};
  const recentWins: PortfolioInsights['recentWins'] = [];

  for (const d of decisions) {
    const cat = d.category as DecisionCategory;
    if (!byCategory[cat]) byCategory[cat] = { committed: 0, helped: 0, withOutcomes: 0 };

    const snap = d.predictionSnapshot;
    if (!snap) continue;
    totalCommitted++;
    byCategory[cat].committed++;

    if (snap.followedRecommendation) followedRecommendationCount++;

    const checkins = d.outcomeCheckIns ?? [];
    if (checkins.length === 0) continue;

    withOutcomes++;
    byCategory[cat].withOutcomes++;

    const latest = [...checkins].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )[0];
    const delta = Math.abs(snap.predictedRegret - latest.actualRegret);
    deltas.push(delta);

    if (delta <= HELPED_DELTA_THRESHOLD) {
      modelHelpedCount++;
      byCategory[cat].helped++;
      if (snap.followedRecommendation) {
        followedAndHelpedCount++;
        satisfactionFollowed.push(latest.satisfaction);
      }
      recentWins.push({
        id: d.id,
        title: d.title,
        delta: Math.round(delta * 10) / 10,
        satisfaction: latest.satisfaction,
      });
    }
  }

  recentWins.sort((a, b) => a.delta - b.delta);

  const avgDelta = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : null;
  const accuracyScore = avgDelta !== null ? Math.max(0, Math.min(100, Math.round(100 - avgDelta))) : null;
  const avgSat =
    satisfactionFollowed.length > 0
      ? Math.round(
          (satisfactionFollowed.reduce((a, b) => a + b, 0) / satisfactionFollowed.length) * 10,
        ) / 10
      : null;

  let headline = 'Commit decisions and log outcomes to see how the model performs for you.';
  if (withOutcomes > 0) {
    headline = `The model helped on ${modelHelpedCount} of ${withOutcomes} tracked decisions (within ${HELPED_DELTA_THRESHOLD} pts of predicted regret).`;
  } else if (totalCommitted > 0) {
    headline = `${totalCommitted} committed — log outcome check-ins to prove value over time.`;
  }

  return {
    totalDecisions: decisions.length,
    totalCommitted,
    withOutcomes,
    modelHelpedCount,
    followedRecommendationCount,
    followedAndHelpedCount,
    avgSatisfactionWhenFollowed: avgSat,
    accuracyScore,
    byCategory,
    recentWins: recentWins.slice(0, 5),
    headline,
  };
}
