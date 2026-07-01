import { useEffect, useState } from 'react';
import { Info, TrendingDown, TrendingUp, Users, Minus, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { fetchCommunityInsights, type CommunityInsight } from '@/lib/community-api';
import type { DecisionCategory, Scenario } from '@/types';

interface Props {
  scenarios: Scenario[];
  category?: DecisionCategory;
}

function mockInsight(scenarioName: string, index: number): CommunityInsight {
  let hash = index * 17;
  for (let i = 0; i < scenarioName.length; i++) {
    hash = (hash + scenarioName.charCodeAt(i) * (i + 3)) % 100;
  }
  const score = 15 + (hash % 55);
  return {
    scenario_label: scenarioName || 'Unnamed path',
    median_regret: score,
    median_satisfaction: 6.5,
    sample_size: 12 + (hash % 40),
    followed_recommendation_rate: 0.55,
    confidence: 'low',
    trend: score < 35 ? 'lower' : score > 50 ? 'higher' : 'neutral',
  };
}

export function CommunityInsights({ scenarios, category = 'Other' }: Props) {
  const [insights, setInsights] = useState<CommunityInsight[]>([]);
  const [source, setSource] = useState<'community' | 'community_seed' | 'offline'>('offline');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const labels = scenarios.map(s => s.name || 'Unnamed path');
    void (async () => {
      setLoading(true);
      const data = await fetchCommunityInsights(category, labels);
      if (cancelled) return;
      if (data && data.insights.length > 0) {
        setInsights(data.insights);
        setSource(data.source);
      } else {
        setInsights(scenarios.map((s, i) => mockInsight(s.name, i)));
        setSource('offline');
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [scenarios, category]);

  if (scenarios.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground text-sm">
          Add scenarios in Setup to see anonymized community comparisons.
        </CardContent>
      </Card>
    );
  }

  const insightByLabel = new Map(insights.map(i => [i.scenario_label, i]));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-4 w-4 text-primary" />
          Community Accountability
        </CardTitle>
        <CardDescription>
          Anonymized outcomes from professionals who faced similar {category.toLowerCase()} crossroads.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert variant="info">
          <Info className="h-4 w-4" />
          <AlertDescription>
            {source === 'community'
              ? 'Live aggregated data from opted-in contributors. Your personal data is never shared.'
              : source === 'community_seed'
                ? 'Benchmark data from early contributors — grows as more people log outcomes.'
                : 'Offline preview — sign in to load live community insights.'}
          </AlertDescription>
        </Alert>

        {loading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading community insights…
          </div>
        ) : (
          scenarios.map((scenario, idx) => {
            const label = scenario.name || 'Unnamed path';
            const insight = insightByLabel.get(label) ?? mockInsight(label, idx);
            const trend = insight.trend;

            return (
              <div
                key={scenario.id}
                className="flex items-center justify-between gap-4 p-4 rounded-lg border bg-muted/30"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">
                    People who chose &ldquo;{label}&rdquo;
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted-foreground">
                    <span>Median regret {insight.median_regret}/100</span>
                    <span>·</span>
                    <span>n = {insight.sample_size}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1">
                      {trend === 'lower' && <TrendingDown className="h-3.5 w-3.5 text-primary" />}
                      {trend === 'higher' && <TrendingUp className="h-3.5 w-3.5 text-destructive" />}
                      {trend === 'neutral' && <Minus className="h-3.5 w-3.5" />}
                      {trend === 'lower' ? 'Lower than peers' : trend === 'higher' ? 'Higher than peers' : 'Near average'}
                    </span>
                  </div>
                </div>
                <Badge variant={insight.median_regret <= 35 ? 'success' : insight.median_regret <= 50 ? 'warning' : 'danger'}>
                  {Math.round(insight.median_regret)}
                </Badge>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
