import { Shield } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { generateMitigations } from '@/lib/decision-logic';
import type { Decision, SimulationResult } from '@/types';

interface Props {
  decision: Decision;
  result: SimulationResult;
  focusScenarioId?: string;
}

export function MitigationsPanel({ decision, result, focusScenarioId }: Props) {
  const mitigations = generateMitigations(decision, result).filter(
    m => !focusScenarioId || m.scenarioId === focusScenarioId,
  );

  return (
    <div className="space-y-4">
      <Card className="border-primary/20 bg-accent/30">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Shield className="h-4 w-4 text-primary" />
            Contingency Planning
          </CardTitle>
          <CardDescription>
            Mitigations derived from your sensitivity analysis and decision category.
          </CardDescription>
        </CardHeader>
      </Card>

      {mitigations.map(m => (
        <Card key={m.scenarioId}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{m.scenarioName}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {m.items.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground flex gap-2">
                  <span className="text-primary font-medium">{i + 1}.</span>
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
