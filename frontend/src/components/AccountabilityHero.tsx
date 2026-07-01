import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, CalendarCheck, HeartPulse, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { AccountabilitySnapshot } from '@/lib/accountability';

interface Props {
  snapshot: AccountabilitySnapshot;
}

export function AccountabilityHero({ snapshot }: Props) {
  return (
    <Card className="mb-8 border-primary/30 bg-gradient-to-br from-accent/40 to-background overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <Badge variant="secondary" className="uppercase tracking-wide text-xs">
              Decision Accountability
            </Badge>
            <CardTitle className="text-2xl font-serif">Your accountability score</CardTitle>
            <CardDescription className="text-base max-w-xl">{snapshot.headline}</CardDescription>
          </div>
          <div className="text-center shrink-0">
            <p className="text-5xl font-serif font-semibold text-primary">{snapshot.score}</p>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">out of 100</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <Progress value={snapshot.score} className="h-2" />

        <div className="grid sm:grid-cols-4 gap-3 text-sm">
          <div className="rounded-lg border bg-card p-3">
            <p className="text-xs text-muted-foreground">Committed</p>
            <p className="text-xl font-serif">{snapshot.committedCount}</p>
          </div>
          <div className="rounded-lg border bg-card p-3">
            <p className="text-xs text-muted-foreground">Outcomes logged</p>
            <p className="text-xl font-serif">{snapshot.withOutcomes}</p>
          </div>
          <div className="rounded-lg border bg-card p-3">
            <p className="text-xs text-muted-foreground">Model helped</p>
            <p className="text-xl font-serif">{snapshot.modelHelpedCount}</p>
          </div>
          <div className="rounded-lg border bg-card p-3">
            <p className="text-xs text-muted-foreground">Accuracy</p>
            <p className="text-xl font-serif">
              {snapshot.accuracyScore !== null ? `${snapshot.accuracyScore}%` : '—'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            asChild
            variant={snapshot.nextAction.priority === 'urgent' ? 'default' : 'default'}
            className={snapshot.nextAction.priority === 'urgent' ? 'bg-destructive hover:bg-destructive/90' : ''}
          >
            <Link to={snapshot.nextAction.href}>
              {snapshot.nextAction.priority === 'urgent' && <AlertCircle className="h-4 w-4" />}
              {snapshot.nextAction.label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/decision-health">
              <HeartPulse className="h-4 w-4" /> Decision Health
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/reviews">
              <CalendarCheck className="h-4 w-4" /> Review queue
            </Link>
          </Button>
        </div>

        {snapshot.committedCount === 0 && (
          <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Target className="h-5 w-5 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-teal-900">Start with a career crossroads</p>
                <p className="text-sm text-teal-800/80">
                  Our wedge: Stay vs. Leave — the most common high-stakes decision for ambitious professionals.
                </p>
              </div>
            </div>
            <Button asChild className="shrink-0 bg-teal-700 hover:bg-teal-600">
              <Link to="/decisions/new?template=job-change">Career decision</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
