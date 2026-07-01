import { cn } from '@/lib/utils';
import type { Scenario, SimulationResult } from '@/types';
import { Badge, regretBadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

interface Props {
  scenarios: Scenario[];
  result: SimulationResult | null;
  progress: number;
  activeScenarioId?: string;
  onSelectScenario?: (id: string) => void;
}

export function ScenarioSidebar({
  scenarios,
  result,
  progress,
  activeScenarioId,
  onSelectScenario,
}: Props) {
  return (
    <Card className="h-fit lg:sticky lg:top-36">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Scenarios</CardTitle>
        <Progress value={progress} className="h-1.5" />
        <p className="text-xs text-muted-foreground">{progress}% complete</p>
      </CardHeader>
      <CardContent className="space-y-2">
        {scenarios.map(s => {
          const regret = result?.regretScores.find(r => r.id === s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectScenario?.(s.id)}
              className={cn(
                'w-full text-left p-3 rounded-lg border transition-colors cursor-pointer',
                activeScenarioId === s.id
                  ? 'border-primary bg-accent'
                  : 'border-border hover:border-primary/40 hover:bg-muted/50',
              )}
            >
              <p className="text-sm font-medium truncate">{s.name || 'Unnamed'}</p>
              {regret && (
                <Badge variant={regretBadgeVariant(regret.regretScore)} className="mt-1">
                  {regret.regretScore}
                </Badge>
              )}
            </button>
          );
        })}
        {scenarios.length === 0 && (
          <p className="text-xs text-muted-foreground italic">Add scenarios in Setup</p>
        )}
      </CardContent>
    </Card>
  );
}
