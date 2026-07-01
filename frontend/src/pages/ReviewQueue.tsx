import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Calendar, CheckCircle2, ClipboardList } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { SyncStatusBadge } from '@/components/SyncStatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getReviewQueue } from '@/lib/review-queue';

export function ReviewQueue() {
  const items = useMemo(() => getReviewQueue(), []);
  const overdue = items.filter(i => i.overdue);
  const upcoming = items.filter(i => !i.overdue);

  return (
    <AppShell
      title="Review queue"
      subtitle="Stay accountable"
      backTo="/dashboard"
      actions={<SyncStatusBadge />}
    >
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <p className="text-muted-foreground">
          Scheduled reviews and outcome check-ins keep your decision history honest — and feed Decision
          Health accuracy over time.
        </p>

        {items.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center space-y-3">
              <CheckCircle2 className="h-10 w-10 mx-auto text-muted-foreground" />
              <p className="font-medium">All caught up</p>
              <p className="text-sm text-muted-foreground">
                No reviews due in the next 30 days. Commit a decision to start tracking outcomes.
              </p>
              <Button asChild variant="outline">
                <Link to="/decisions/new">New decision</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {overdue.length > 0 && (
              <Card className="border-destructive/40">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2 text-destructive">
                    <AlertCircle className="h-4 w-4" /> Overdue ({overdue.length})
                  </CardTitle>
                  <CardDescription>These need your attention first.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {overdue.map(item => (
                    <div key={`${item.kind}-${item.decisionId}`}>
                      <ReviewRow item={item} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {upcoming.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Calendar className="h-4 w-4" /> Upcoming ({upcoming.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {upcoming.map(item => (
                    <div key={`${item.kind}-${item.decisionId}`}>
                      <ReviewRow item={item} />
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ClipboardList className="h-4 w-4" /> How reviews work
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong className="text-foreground">Scheduled review</strong> — date you set when exploring
              a decision (default 90 days after commit).
            </p>
            <p>
              <strong className="text-foreground">Outcome check-in</strong> — log actual regret &
              satisfaction so Decision Health can compare predictions vs reality.
            </p>
          </CardContent>
        </Card>
      </main>
    </AppShell>
  );
}

function ReviewRow({ item }: { item: ReturnType<typeof getReviewQueue>[number] }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border bg-card">
      <div className="min-w-0 space-y-1">
        <p className="font-medium truncate">{item.title}</p>
        <p className="text-xs text-muted-foreground">{item.reason}</p>
        <div className="flex gap-2">
          <Badge variant={item.kind === 'outcome_due' ? 'secondary' : 'outline'} className="text-xs">
            {item.kind === 'outcome_due' ? 'Outcome' : 'Review'}
          </Badge>
          {item.overdue && (
            <Badge variant="destructive" className="text-xs">
              Overdue
            </Badge>
          )}
        </div>
      </div>
      <Button asChild size="sm">
        <Link to={`/workspace/${item.decisionId}`}>
          {item.kind === 'outcome_due' ? 'Log outcome' : 'Open decision'}
        </Link>
      </Button>
    </div>
  );
}
