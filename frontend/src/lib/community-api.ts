import { authHeaders, isAuthenticated } from '@/lib/auth';
import type { DecisionCategory } from '@/types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export interface CommunityInsight {
  scenario_label: string;
  median_regret: number;
  median_satisfaction: number;
  sample_size: number;
  followed_recommendation_rate: number;
  confidence: 'low' | 'medium' | 'high';
  trend: 'lower' | 'higher' | 'neutral';
}

export interface CommunityInsightsResponse {
  category: string;
  total_samples: number;
  category_median_regret: number | null;
  insights: CommunityInsight[];
  source: 'community' | 'community_seed';
}

export interface CommunityOutcomePayload {
  category: string;
  scenario_label: string;
  predicted_regret: number;
  actual_regret: number;
  delta: number;
  satisfaction: number;
  followed_recommendation: boolean;
  period: string;
}

export async function fetchCommunityInsights(
  category: DecisionCategory,
  scenarioLabels: string[],
): Promise<CommunityInsightsResponse | null> {
  if (!isAuthenticated()) return null;
  const params = new URLSearchParams({ category });
  if (scenarioLabels.length > 0) {
    params.set('scenarios', scenarioLabels.join(','));
  }
  try {
    const res = await fetch(`${API_URL}/api/v1/community/insights?${params}`, {
      headers: authHeaders(),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function submitCommunityOutcomes(
  outcomes: CommunityOutcomePayload[],
): Promise<{ ingested: number; skipped: number } | null> {
  if (!isAuthenticated() || outcomes.length === 0) return null;
  try {
    const res = await fetch(`${API_URL}/api/v1/community/outcomes`, {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ outcomes }),
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}
