import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Sparkles, Target, TrendingUp } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { SyncStatusBadge } from '@/components/SyncStatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { computePortfolioInsights, type PortfolioInsights } from '@/lib/portfolio-analytics';

export function Portfolio() {
  const insights = useMemo(() => computePortfolioInsights(), []);
  const helpRate =
    insights.withOutcomes > 0
      ? Math.round((insights.modelHelpedCount / insights.withOutcomes) * 100)
      : null;

  return (
    <AppShell
      title="Decision portfolio"
      subtitle="Cross-decision proof"
      backTo="/dashboard"
      actions={<SyncStatusBadge />}
    >
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <p className="text-muted-foreground">{insights.headline}</p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Committed" value={insights.totalCommitted} />
          <StatCard label="With outcomes" value={insights.withOutcomes} />
          <StatCard label="Model helped" value={insights.modelHelpedCount} accent />
          <StatCard
            label="Help rate"
            value={helpRate !== null ? `${helpRate}%` : '—'}
          />
        </div>

        {insights.followedRecommendationCount > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-4 w-4" /> When you followed the model
              </CardTitle>
              <CardDescription>
                {insights.followedAndHelpedCount} of {insights.followedRecommendationCount} followed
                recommendations landed within 15 pts of predicted regret.
                {insights.avgSatisfactionWhenFollowed !== null &&
                  ` Avg satisfaction ${insights.avgSatisfactionWhenFollowed}/10.`}
              </CardDescription>
            </CardHeader>
            {insights.accuracyScore !== null && (
              <CardContent>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-muted-foreground shrink-0">Portfolio accuracy</span>
                  <Progress value={insights.accuracyScore} className="h-2 flex-1" />
                  <span className="font-medium">{insights.accuracyScore}%</span>
                </div>
              </CardContent>
            )}
          </Card>
        )}

        {insights.recentWins.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4" /> Best predictions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {insights.recentWins.map(w => (
                <Link
                  key={w.id}
                  to={`/workspace/${w.id}`}
                  className="flex justify-between items-center p-2 rounded-lg border hover:border-primary/40 text-sm"
                >
                  <span className="truncate">{w.title}</span>
                  <span className="text-muted-foreground shrink-0 ml-2">
                    Δ {w.delta} · {w.satisfaction}/10
                  </span>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4" /> By category
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(Object.entries(insights.byCategory) as Array<[string, PortfolioInsights['byCategory'][string]]>).filter(
              ([, v]) => v.committed > 0,
            ).length === 0 ? (
              <p className="text-sm text-muted-foreground">No committed decisions yet.</p>
            ) : (
              (Object.entries(insights.byCategory) as Array<[string, PortfolioInsights['byCategory'][string]]>)
                .filter(([, stats]) => stats.committed > 0)
                .map(([cat, stats]) => (
                  <div key={cat} className="flex flex-wrap items-center gap-2 text-sm">
                    <Badge variant="secondary">{cat}</Badge>
                    <span>
                      {stats.helped}/{stats.withOutcomes || stats.committed} helped
                    </span>
                    <span className="text-muted-foreground">({stats.committed} committed)</span>
                  </div>
                ))
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button asChild variant="outline">
            <Link to="/decision-health">
              <TrendingUp className="h-4 w-4" /> Decision Health
            </Link>
          </Button>
          <Button asChild>
            <Link to="/reviews">Review queue</Link>
          </Button>
        </div>
      </main>
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: boolean;
}) {
  return (
    <Card className={accent ? 'border-primary/30 bg-accent/20' : undefined}>
      <CardHeader className="pb-2">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl font-serif">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}
