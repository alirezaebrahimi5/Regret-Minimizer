import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { evaluateSecurityChecklist, securityScore } from '@/lib/security-checklist';
import { fetchMetricsSummary, type MetricsSummary } from '@/lib/metrics';
import { useEffect, useState } from 'react';

export function LaunchReadiness() {
  const items = useMemo(() => evaluateSecurityChecklist(), []);
  const score = securityScore(items);
  const [metrics, setMetrics] = useState<MetricsSummary | null>(null);

  useEffect(() => {
    void fetchMetricsSummary().then(setMetrics);
  }, []);

  return (
    <AppShell title="Launch readiness" subtitle="Week 12 checklist" backTo="/settings">
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" /> Security & trust score
            </CardTitle>
            <CardDescription>
              Production checklist for accounts, sync, proof, and backups. Optional items don&apos;t
              affect the score.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-3xl font-serif">{score}%</span>
              <Progress value={score} className="h-2 flex-1" />
            </div>
            <ul className="space-y-3">
              {items.map(item => (
                <li key={item.id} className="flex gap-3 text-sm">
                  {item.passed ? (
                    <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-muted-foreground shrink-0" />
                  )}
                  <div>
                    <p className="font-medium flex items-center gap-2">
                      {item.label}
                      {item.optional && (
                        <Badge variant="outline" className="text-xs font-normal">
                          Optional
                        </Badge>
                      )}
                    </p>
                    <p className="text-muted-foreground">{item.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {metrics && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Your product activity</CardTitle>
              <CardDescription>Events tracked for retention — synced when signed in.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <MetricCell label="Decisions created" value={metrics.decision_created} />
              <MetricCell label="Committed" value={metrics.decision_committed} />
              <MetricCell label="Outcomes logged" value={metrics.outcome_logged} />
              <MetricCell label="Sign-ins" value={metrics.login} />
              <MetricCell label="Onboarding done" value={metrics.onboarding_completed} />
              <MetricCell label="Total events" value={metrics.total} />
            </CardContent>
          </Card>
        )}

        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link to="/settings">Settings</Link>
          </Button>
          <Button asChild>
            <Link to="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </main>
    </AppShell>
  );
}

function MetricCell({ label, value }: { label: string; value: number }) {
  return (
    <div className="p-3 rounded-lg border">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="text-xl font-serif">{value}</p>
    </div>
  );
}
