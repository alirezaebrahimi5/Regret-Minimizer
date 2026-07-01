import { Lightbulb, MessageCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { generateInsights } from '@/lib/decision-logic';
import type { Decision, SimulationResult } from '@/types';

interface Props {
  decision: Decision;
  result: SimulationResult;
}

export function InsightsPanel({ decision, result }: Props) {
  const { rationale, prompts } = generateInsights(decision, result);
  const best = result.regretScores[0];

  return (
    <div className="space-y-6">
      {best && (
        <Card className="border-primary/20 bg-accent/40">
          <CardHeader>
            <CardTitle className="text-primary font-serif">Regret-Minimized Path</CardTitle>
            <CardDescription>{best.name} · projected regret {best.regretScore}/100</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed">{rationale}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lightbulb className="h-4 w-4 text-primary" />
            Future Self Prompts
          </CardTitle>
          <CardDescription>Use these to journal or talk through the decision with someone you trust.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {prompts.map((prompt, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <MessageCircle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                <span className="font-reflect text-foreground/90">{prompt}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
