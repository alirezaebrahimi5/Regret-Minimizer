import { computePortfolioInsights } from '@/lib/portfolio-analytics';
import { countOverdueReviews, getReviewQueue } from '@/lib/review-queue';

export interface AccountabilitySnapshot {
  score: number;
  accuracyScore: number | null;
  overdueCount: number;
  pendingOutcomes: number;
  committedCount: number;
  withOutcomes: number;
  modelHelpedCount: number;
  checkInStreak: number;
  nextAction: {
    label: string;
    href: string;
    priority: 'urgent' | 'normal';
  };
  headline: string;
}

function computeCheckInStreak(): number {
  const queue = getReviewQueue();
  if (queue.some(i => i.overdue && i.kind === 'outcome_due')) return 0;
  const portfolio = computePortfolioInsights();
  if (portfolio.withOutcomes === 0) return 0;
  return Math.min(portfolio.withOutcomes, 12);
}

export function computeAccountabilitySnapshot(): AccountabilitySnapshot {
  const portfolio = computePortfolioInsights();
  const queue = getReviewQueue();
  const overdueCount = countOverdueReviews();
  const pendingOutcomes = queue.filter(i => i.kind === 'outcome_due').length;
  const checkInStreak = computeCheckInStreak();

  let score = 0;
  if (portfolio.totalCommitted > 0) score += 20;
  score += Math.min(25, portfolio.withOutcomes * 8);
  if (portfolio.accuracyScore !== null) {
    score += Math.round((portfolio.accuracyScore / 100) * 30);
  }
  if (overdueCount === 0 && portfolio.totalCommitted > 0) score += 25;
  else if (overdueCount === 0) score += 10;
  score = Math.min(100, score);

  let nextAction: AccountabilitySnapshot['nextAction'];
  if (overdueCount > 0) {
    nextAction = {
      label: `Complete ${overdueCount} overdue review${overdueCount > 1 ? 's' : ''}`,
      href: '/reviews',
      priority: 'urgent',
    };
  } else if (portfolio.totalCommitted === 0) {
    nextAction = {
      label: 'Start with a career decision',
      href: '/decisions/new?template=job-change',
      priority: 'normal',
    };
  } else if (portfolio.withOutcomes < portfolio.totalCommitted) {
    nextAction = {
      label: 'Log an outcome check-in',
      href: '/reviews',
      priority: 'normal',
    };
  } else {
    nextAction = {
      label: 'Review Decision Health',
      href: '/decision-health',
      priority: 'normal',
    };
  }

  let headline = 'Commit to a path, then check back in — accountability builds clarity.';
  if (overdueCount > 0) {
    headline = `${overdueCount} review${overdueCount > 1 ? 's' : ''} overdue. Closing the loop keeps your decision history honest.`;
  } else if (portfolio.withOutcomes > 0) {
    headline = portfolio.headline;
  } else if (portfolio.totalCommitted > 0) {
    headline = `${portfolio.totalCommitted} committed — log how it turned out to prove the model helped.`;
  }

  return {
    score,
    accuracyScore: portfolio.accuracyScore,
    overdueCount,
    pendingOutcomes,
    committedCount: portfolio.totalCommitted,
    withOutcomes: portfolio.withOutcomes,
    modelHelpedCount: portfolio.modelHelpedCount,
    checkInStreak,
    nextAction,
    headline,
  };
}
