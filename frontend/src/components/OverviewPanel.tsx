import { Badge, regretBadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { computeDecisionProgress } from '@/lib/decision-logic';
import type { Decision, SimulationResult } from '@/types';
import { STATUS_LABELS } from '@/types';

interface Props {
  decision: Decision;
  result: SimulationResult | null;
}

export function OverviewPanel({ decision, result }: Props) {
  const progress = computeDecisionProgress(decision);
  const best = result?.regretScores[0];
  const chosen = decision.scenarios.find(s => s.id === decision.chosenScenarioId);
  const scenarioError = decision.scenarios.length < 2 ? 'Add at least 2 scenarios' : null;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
        </CardHeader>
        <CardContent>
          <Badge variant="secondary" className="mb-2">{STATUS_LABELS[decision.status]}</Badge>
          <p className="text-2xl font-serif font-semibold">{progress}%</p>
          <Progress value={progress} className="mt-2 h-1.5" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {chosen ? 'Chosen Path' : 'Best Path'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {chosen ? (
            <>
              <p className="text-lg font-semibold truncate">{chosen.name}</p>
              {decision.reviewDate && (
                <p className="text-xs text-muted-foreground mt-1">
                  Review by {new Date(decision.reviewDate).toLocaleDateString()}
                </p>
              )}
            </>
          ) : best ? (
            <>
              <p className="text-lg font-semibold truncate">{best.name}</p>
              <Badge variant={regretBadgeVariant(best.regretScore)} className="mt-2">
                {best.regretScore} regret
              </Badge>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Rate scenarios to see recommendation</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Scenarios</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-serif font-semibold">{decision.scenarios.length}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {scenarioError ?? `${decision.criteria.length} factors`}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Reflections</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-serif font-semibold">
            {decision.moodEntries.length + decision.outcomeCheckIns.length}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {decision.journalEntry.trim() ? 'Journal started' : 'No journal yet'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
