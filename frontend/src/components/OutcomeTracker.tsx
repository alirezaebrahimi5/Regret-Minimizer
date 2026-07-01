import { v4 as uuidv4 } from 'uuid';
import { TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatRelativeTime } from '@/lib/storage';
import type { Decision, OutcomeCheckIn } from '@/types';
import { OUTCOME_PERIODS } from '@/types';
import { useState } from 'react';

interface Props {
  decision: Decision;
  onChange: (decision: Decision) => void;
}

export function OutcomeTracker({ decision, onChange }: Props) {
  const [period, setPeriod] = useState<OutcomeCheckIn['period']>('90d');
  const [actualRegret, setActualRegret] = useState(30);
  const [satisfaction, setSatisfaction] = useState(7);
  const [note, setNote] = useState('');

  if (decision.status !== 'decided') {
    return (
      <Card className="border-dashed">
        <CardContent className="py-8 text-center text-sm text-muted-foreground">
          Commit to a path first to track how reality compares to your simulation.
        </CardContent>
      </Card>
    );
  }

  const projected = decision.chosenScenarioId
    ? 'Compare your actual experience against what you modeled.'
    : '';

  const addCheckIn = () => {
    const entry: OutcomeCheckIn = {
      id: uuidv4(),
      period,
      actualRegret,
      satisfaction,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
    onChange({ ...decision, outcomeCheckIns: [entry, ...decision.outcomeCheckIns] });
    import('@/lib/metrics').then(m => m.trackEvent('outcome_logged', { decision_id: decision.id })).catch(() => {});
    setNote('');
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-4 w-4 text-primary" />
            Actual vs. Simulated
          </CardTitle>
          <CardDescription>
            Log how the decision is playing out over time. {projected}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="mb-2 block">Check-in period</Label>
            <Select value={period} onValueChange={v => setPeriod(v as OutcomeCheckIn['period'])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {OUTCOME_PERIODS.map(p => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="mb-2 block">Actual regret felt: {actualRegret}/100</Label>
            <Slider min={0} max={100} step={1} value={[actualRegret]} onValueChange={([v]) => setActualRegret(v)} />
          </div>
          <div>
            <Label className="mb-2 block">Life satisfaction: {satisfaction}/10</Label>
            <Slider min={1} max={10} step={1} value={[satisfaction]} onValueChange={([v]) => setSatisfaction(v)} />
          </div>
          <Textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="What surprised you? What would you tell past-you?"
            className="font-reflect min-h-[80px]"
          />
          <Button onClick={addCheckIn}>Save outcome check-in</Button>
        </CardContent>
      </Card>

      {decision.outcomeCheckIns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Outcome history</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {decision.outcomeCheckIns.map(o => (
              <div key={o.id} className="p-3 rounded-lg border bg-muted/30 text-sm">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>{OUTCOME_PERIODS.find(p => p.id === o.period)?.label ?? o.period}</span>
                  <span>{formatRelativeTime(o.createdAt)}</span>
                </div>
                <p>
                  Regret <strong>{o.actualRegret}</strong>/100 · Satisfaction{' '}
                  <strong>{o.satisfaction}</strong>/10
                </p>
                {o.note && <p className="mt-1 font-reflect text-muted-foreground">{o.note}</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
