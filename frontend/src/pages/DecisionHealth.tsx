import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Target, TrendingUp, CalendarCheck } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { SyncStatusBadge } from '@/components/SyncStatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { computeAccountabilitySnapshot } from '@/lib/accountability';
import { computePortfolioInsights } from '@/lib/portfolio-analytics';
import { fetchOutcomeSummary, fullSync, computeLocalOutcomeSummary, type OutcomeSummary } from '@/lib/sync';

export function DecisionHealth() {
  const [summary, setSummary] = useState<OutcomeSummary>(() => computeLocalOutcomeSummary());
  const [loading, setLoading] = useState(true);
  const accountability = computeAccountabilitySnapshot();
  const portfolio = computePortfolioInsights();

  const refresh = async () => {
    setLoading(true);
    await fullSync();
    const data = await fetchOutcomeSummary();
    if (data) setSummary(data);
    setLoading(false);
  };

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <AppShell
      title="Decision Health"
      subtitle="Accountability proof"
      backTo="/dashboard"
      actions={<SyncStatusBadge />}
    >
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <p className="text-muted-foreground">
          This is the core of Regret Minimizer — not simulations on day one, but proof that your decision
          process worked months later. Accountability score: <strong>{accountability.score}/100</strong>.
        </p>

        {portfolio.recentWins.length > 0 && (
          <Card className="border-teal-200 bg-teal-50/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-serif flex items-center gap-2">
                <Target className="h-4 w-4 text-teal-700" /> Model helped
              </CardTitle>
              <CardDescription>{portfolio.headline}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {portfolio.recentWins.slice(0, 3).map(win => (
                <Link
                  key={win.id}
                  to={`/workspace/${win.id}?tab=journal`}
                  className="flex justify-between text-sm p-2 rounded-lg hover:bg-teal-100/50"
                >
                  <span>{win.title}</span>
                  <span className="text-muted-foreground">Δ {win.delta} · sat {win.satisfaction}/10</span>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="grid sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Model accuracy</CardDescription>
              <CardTitle className="text-3xl font-serif">
                {summary.accuracy_score !== null ? `${summary.accuracy_score}%` : '—'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {summary.average_prediction_error !== null && (
                <p className="text-xs text-muted-foreground">
                  Avg. error {summary.average_prediction_error} pts on regret scale
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Tracked outcomes</CardDescription>
              <CardTitle className="text-3xl font-serif">{summary.decisions_with_outcomes}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Committed decisions</CardDescription>
              <CardTitle className="text-3xl font-serif">{summary.total_committed}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {summary.total_committed === 0 && (
          <Card className="border-dashed">
            <CardContent className="py-10 text-center text-muted-foreground">
              <Target className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p>Commit to a path in any decision workspace, then log a 30/90-day outcome check-in.</p>
              <Button asChild className="mt-4">
                <Link to="/dashboard">Go to decisions</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {summary.items.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-serif flex items-center gap-2">
                <TrendingUp className="h-4 w-4" /> Prediction vs reality
              </CardTitle>
              <CardDescription>Lower delta = the model understood your situation well.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {summary.items.map(item => (
                <Link
                  key={item.decision_id}
                  to={`/workspace/${item.decision_id}?tab=journal`}
                  className="block p-4 rounded-xl border hover:border-primary/40 transition-colors"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                    <p className="font-medium">{item.title}</p>
                    <Badge variant={item.delta <= 15 ? 'success' : item.delta <= 30 ? 'secondary' : 'outline'}>
                      Δ {item.delta}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm mb-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Predicted regret</p>
                      <p className="font-medium">{item.predicted_regret}/100</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Actual regret</p>
                      <p className="font-medium">{item.actual_regret}/100</p>
                    </div>
                  </div>
                  <Progress value={Math.max(0, 100 - item.delta)} className="h-1.5" />
                  <p className="text-xs text-muted-foreground mt-2">
                    Satisfaction {item.satisfaction}/10 ·{' '}
                    {item.followed_recommendation ? 'Followed recommendation' : 'Chose alternate path'}
                  </p>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => refresh()} disabled={loading}>
            <Activity className="h-4 w-4" /> {loading ? 'Refreshing…' : 'Refresh from cloud'}
          </Button>
          <Button variant="outline" asChild>
            <Link to="/reviews">
              <CalendarCheck className="h-4 w-4" /> Review queue
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/decisions/new?template=job-change">Career wedge</Link>
          </Button>
        </div>
      </main>
    </AppShell>
  );
}
