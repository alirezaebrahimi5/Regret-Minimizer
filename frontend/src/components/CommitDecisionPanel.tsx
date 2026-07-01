import { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import type { Decision, SimulationResult } from '@/types';

interface Props {
  decision: Decision;
  simulation: SimulationResult | null;
  onCommit: (scenarioId: string) => void;
  onUndoCommit: () => void;
}

export function CommitDecisionPanel({ decision, simulation, onCommit, onUndoCommit }: Props) {
  const [selectedId, setSelectedId] = useState(decision.chosenScenarioId ?? simulation?.bestOptionId ?? '');

  const chosen = decision.scenarios.find(s => s.id === decision.chosenScenarioId);
  const isDecided = decision.status === 'decided' && !!decision.chosenScenarioId;

  if (isDecided && chosen) {
    return (
      <Card className="border-primary/30 bg-accent/30">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-primary">
            <CheckCircle2 className="h-5 w-5" />
            Decision committed
          </CardTitle>
          <CardDescription>
            You chose <strong>{chosen.name}</strong>
            {decision.decidedAt && (
              <> on {new Date(decision.decidedAt).toLocaleDateString()}</>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" size="sm" onClick={onUndoCommit}>
            <RotateCcw className="h-4 w-4" /> Reopen for analysis
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!simulation || decision.scenarios.length < 2) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-serif">Commit to a path</CardTitle>
        <CardDescription>
          Record your choice to unlock outcome tracking. Recommended:{' '}
          <Badge variant="success" className="ml-1">
            {simulation.regretScores[0]?.name} ({simulation.regretScores[0]?.regretScore} regret)
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label className="mb-2 block">Which path are you taking?</Label>
          <Select value={selectedId} onValueChange={setSelectedId}>
            <SelectTrigger>
              <SelectValue placeholder="Select scenario" />
            </SelectTrigger>
            <SelectContent>
              {decision.scenarios.map(s => {
                const regret = simulation.regretScores.find(r => r.id === s.id);
                return (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name || 'Unnamed'} {regret ? `(regret ${regret.regretScore})` : ''}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
        <Button
          disabled={!selectedId}
          onClick={() => selectedId && onCommit(selectedId)}
          className="w-full sm:w-auto"
        >
          <CheckCircle2 className="h-4 w-4" /> Commit to this path
        </Button>
      </CardContent>
    </Card>
  );
}
