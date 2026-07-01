import { Plus, X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import type { Criterion } from '@/types';

interface Props {
  criteria: Criterion[];
  onChange: (criteria: Criterion[]) => void;
}

export function CriteriaBuilder({ criteria, onChange }: Props) {
  const addCriterion = () => {
    onChange([...criteria, { id: uuidv4(), name: '', weight: 3 }]);
  };

  const updateCriterion = (id: string, updates: Partial<Criterion>) => {
    onChange(criteria.map(c => (c.id === id ? { ...c, ...updates } : c)));
  };

  const removeCriterion = (id: string) => {
    onChange(criteria.filter(c => c.id !== id));
  };

  return (
    <Card className="flex flex-col h-[520px]">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-4">
        <div>
          <CardTitle className="text-base">Decision Factors</CardTitle>
          <CardDescription>What matters most in this decision?</CardDescription>
        </div>
        <Button variant="outline" size="icon" onClick={addCriterion} aria-label="Add factor">
          <Plus className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto space-y-4 min-h-0">
        {criteria.map(criterion => (
          <motion.div
            key={criterion.id}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted/30"
          >
            <div className="flex-1 space-y-3">
              <Input
                value={criterion.name}
                onChange={e => updateCriterion(criterion.id, { name: e.target.value })}
                placeholder="e.g., Financial Upside, Autonomy…"
                className="border-0 bg-transparent px-0 focus-visible:ring-0 font-medium"
              />
              <div>
                <Label className="text-xs text-muted-foreground mb-2 block">
                  Weight: {criterion.weight}
                </Label>
                <Slider
                  min={1}
                  max={5}
                  step={1}
                  value={[criterion.weight]}
                  onValueChange={([v]) => updateCriterion(criterion.id, { weight: v })}
                />
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => removeCriterion(criterion.id)}
              className="text-muted-foreground hover:text-destructive shrink-0"
              aria-label="Remove factor"
            >
              <X className="h-4 w-4" />
            </Button>
          </motion.div>
        ))}
        {criteria.length === 0 && (
          <p className="text-center py-8 text-sm text-muted-foreground italic">
            Add factors that will influence your regret…
          </p>
        )}
      </CardContent>
    </Card>
  );
}
