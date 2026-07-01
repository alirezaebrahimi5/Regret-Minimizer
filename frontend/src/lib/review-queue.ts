import type { Decision } from '@/types';
import { getAllDecisions } from '@/lib/storage';

export type ReviewQueueKind = 'scheduled_review' | 'outcome_due';

export interface ReviewQueueItem {
  decisionId: string;
  title: string;
  kind: ReviewQueueKind;
  dueDate: string;
  overdue: boolean;
  daysUntil: number;
  reason: string;
}

const OUTCOME_GRACE_DAYS = 30;

function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / 86400000);
}

function scheduledReviewItems(now: Date): ReviewQueueItem[] {
  const items: ReviewQueueItem[] = [];
  for (const d of getAllDecisions()) {
    if (!d.reviewDate || d.status === 'archived') continue;
    const due = new Date(d.reviewDate);
    const daysUntil = daysBetween(now, due);
    if (daysUntil > 30) continue;
    items.push({
      decisionId: d.id,
      title: d.title,
      kind: 'scheduled_review',
      dueDate: d.reviewDate,
      overdue: daysUntil < 0,
      daysUntil,
      reason: daysUntil < 0
        ? `Review was due ${Math.abs(daysUntil)} day(s) ago`
        : daysUntil === 0
          ? 'Review due today'
          : `Review in ${daysUntil} day(s)`,
    });
  }
  return items;
}

function outcomeDueItems(now: Date): ReviewQueueItem[] {
  const items: ReviewQueueItem[] = [];
  for (const d of getAllDecisions()) {
    if (d.status !== 'decided' || !d.predictionSnapshot) continue;
    const checkins = d.outcomeCheckIns ?? [];
    const committed = new Date(d.predictionSnapshot.committedAt);
    const daysSinceCommit = daysBetween(committed, now);
    if (daysSinceCommit < OUTCOME_GRACE_DAYS) continue;
    const hasRecentOutcome = checkins.some(
      c => daysBetween(new Date(c.createdAt), now) <= OUTCOME_GRACE_DAYS,
    );
    if (hasRecentOutcome) continue;
    const due = new Date(committed.getTime() + OUTCOME_GRACE_DAYS * 86400000);
    const daysUntil = daysBetween(now, due);
    items.push({
      decisionId: d.id,
      title: d.title,
      kind: 'outcome_due',
      dueDate: due.toISOString().slice(0, 10),
      overdue: daysUntil < 0,
      daysUntil,
      reason:
        daysUntil < 0
          ? 'Log how this decision turned out — helps prove model accuracy'
          : 'Outcome check-in coming up — capture regret & satisfaction',
    });
  }
  return items;
}

export function getReviewQueue(): ReviewQueueItem[] {
  const now = new Date();
  return [...scheduledReviewItems(now), ...outcomeDueItems(now)].sort((a, b) => {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    return a.daysUntil - b.daysUntil;
  });
}

export function countOverdueReviews(): number {
  return getReviewQueue().filter(i => i.overdue).length;
}
