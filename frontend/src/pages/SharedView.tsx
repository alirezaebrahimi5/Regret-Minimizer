import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { decodeShareDecision, getShareByToken } from '@/lib/team-storage';
import { fetchPublicShare } from '@/lib/share-api';
import { computeLocalSimulation } from '@/lib/simulation';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Decision } from '@/types';

export function SharedView() {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [sharedAt, setSharedAt] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!token) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    void (async () => {
      const server = await fetchPublicShare(token);
      if (server?.payload) {
        setDecision(server.payload as Decision);
        setSharedAt(server.created_at);
        setLoading(false);
        return;
      }

      const local = getShareByToken(token);
      const localDecision = local ? decodeShareDecision(local) : null;
      if (local && localDecision) {
        if (local.expiresAt && new Date(local.expiresAt) < new Date()) {
          setNotFound(true);
        } else {
          setDecision(localDecision);
          setSharedAt(local.createdAt);
        }
      } else {
        setNotFound(true);
      }
      setLoading(false);
    })();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6 text-muted-foreground gap-2">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading shared decision…
      </div>
    );
  }

  if (notFound || !decision) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <Card className="max-w-md w-full">
          <CardHeader>
            <CardTitle>Link not found</CardTitle>
            <CardDescription>This share link may have expired or been revoked.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const sim =
    decision.criteria.length && decision.scenarios.length
      ? computeLocalSimulation(decision.criteria, decision.scenarios)
      : null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center font-serif text-sm font-bold">
              RM
            </div>
            <span className="font-medium">Shared decision (read-only)</span>
          </div>
          <Badge variant="outline">View only</Badge>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-serif font-semibold">{decision.title}</h1>
          <p className="text-muted-foreground mt-1">{decision.category} · {decision.status}</p>
        </div>
        {decision.context && (
          <Card>
            <CardHeader><CardTitle className="text-base">Context</CardTitle></CardHeader>
            <CardContent><p className="text-sm">{decision.context}</p></CardContent>
          </Card>
        )}
        {decision.predictionSnapshot && (
          <Card className="border-teal-200 bg-teal-50/40">
            <CardHeader>
              <CardTitle className="text-base">Committed path</CardTitle>
              <CardDescription>Accountability snapshot at commit time</CardDescription>
            </CardHeader>
            <CardContent className="text-sm">
              Chose: <strong>{decision.predictionSnapshot.chosenScenarioName}</strong>
              {' · '}Predicted regret {decision.predictionSnapshot.predictedRegret}/100
            </CardContent>
          </Card>
        )}
        {sim && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Analysis snapshot</CardTitle>
              <CardDescription>Regret-minimized path at time of share</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {sim.regretScores.map(r => (
                <div key={r.id} className="flex justify-between text-sm p-2 rounded-lg bg-muted/40">
                  <span>{r.name}</span>
                  <span className="font-medium">{r.regretScore}/100 regret</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
        {sharedAt && (
          <p className="text-xs text-muted-foreground text-center">
            Shared via Regret Minimizer · {new Date(sharedAt).toLocaleDateString()}
          </p>
        )}
      </main>
    </div>
  );
}
