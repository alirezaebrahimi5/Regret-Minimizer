import { Plus, X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { motion } from 'motion/react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { MAX_SCENARIOS, MIN_SCENARIOS, validateScenarios } from '@/lib/decision-logic';
import type { Criterion, Scenario } from '@/types';

interface Props {
  scenarios: Scenario[];
  criteria: Criterion[];
  onChange: (scenarios: Scenario[]) => void;
}

export function ScenarioBuilder({ scenarios, criteria, onChange }: Props) {
  const validationError = validateScenarios(scenarios);

  const addScenario = () => {
    if (scenarios.length >= MAX_SCENARIOS) return;
    const initialScores = criteria.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.id]: 5 }), {});
    onChange([...scenarios, { id: uuidv4(), name: '', scores: initialScores }]);
  };

  const updateScenario = (id: string, updates: Partial<Scenario>) => {
    onChange(scenarios.map(s => (s.id === id ? { ...s, ...updates } : s)));
  };

  const updateScore = (scenarioId: string, criterionId: string, score: number) => {
    onChange(
      scenarios.map(s =>
        s.id === scenarioId ? { ...s, scores: { ...s.scores, [criterionId]: score } } : s,
      ),
    );
  };

  const removeScenario = (id: string) => {
    onChange(scenarios.filter(s => s.id !== id));
  };

  return (
    <Card className="flex flex-col h-[520px]">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-base">Scenarios</CardTitle>
          <CardDescription>
            Compare {MIN_SCENARIOS}–{MAX_SCENARIOS} paths you are considering
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={addScenario}
          disabled={scenarios.length >= MAX_SCENARIOS}
          aria-label="Add scenario"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto space-y-4 min-h-0">
        {validationError && scenarios.length > 0 && (
          <Alert variant="info">
            <AlertDescription>{validationError}</AlertDescription>
          </Alert>
        )}
        {scenarios.map((scenario, index) => (
          <motion.div
            key={scenario.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-lg border border-border bg-muted/30 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Input
                value={scenario.name}
                onChange={e => updateScenario(scenario.id, { name: e.target.value })}
                placeholder={`Option ${index + 1}…`}
                className="font-medium"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => removeScenario(scenario.id)}
                className="text-muted-foreground hover:text-destructive shrink-0"
                aria-label="Remove scenario"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {criteria.length > 0 ? (
              <div className="space-y-3">
                {criteria.map(criterion => (
                  <div key={criterion.id} className="flex items-center gap-3">
                    <span className="text-sm w-1/3 truncate" title={criterion.name}>
                      {criterion.name || 'Unnamed'}
                    </span>
                    <Slider
                      min={1}
                      max={10}
                      step={1}
                      value={[scenario.scores[criterion.id] ?? 5]}
                      onValueChange={([v]) => updateScore(scenario.id, criterion.id, v)}
                      className="flex-1"
                    />
                    <span className="text-sm font-medium w-6 text-right">
                      {scenario.scores[criterion.id] ?? 5}
                    </span>
                  </div>
                ))}
                <Textarea
                  value={scenario.notes ?? ''}
                  onChange={e => updateScenario(scenario.id, { notes: e.target.value })}
                  placeholder="Notes on this path — assumptions, risks, upside…"
                  className="text-xs min-h-[60px] mt-2"
                />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic">Add decision factors first.</p>
            )}
          </motion.div>
        ))}
        {scenarios.length === 0 && (
          <p className="text-center py-8 text-sm text-muted-foreground italic">
            Add at least two paths to compare…
          </p>
        )}
      </CardContent>
    </Card>
  );
}
