import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { buildTimelineData, TIMELINE_HORIZONS, type TimelineHorizon } from '@/lib/timeline';
import type { Criterion, Scenario } from '@/types';

interface Props {
  criteria: Criterion[];
  scenarios: Scenario[];
  baseRegretById: Record<string, number>;
}

export function TimelineView({ criteria, scenarios, baseRegretById }: Props) {
  const [horizon, setHorizon] = useState<TimelineHorizon>('5y');

  const data = useMemo(
    () => buildTimelineData(criteria, scenarios, baseRegretById, horizon),
    [criteria, scenarios, baseRegretById, horizon],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-serif">Timeline Projection</CardTitle>
        <CardDescription>
          Estimated satisfaction trajectory — higher bars mean lower projected regret at each horizon.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={horizon} onValueChange={v => setHorizon(v as TimelineHorizon)}>
          <TabsList className="mb-6">
            {TIMELINE_HORIZONS.map(h => (
              <TabsTrigger key={h.id} value={h.id}>
                {h.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {TIMELINE_HORIZONS.map(h => (
            <TabsContent key={h.id} value={h.id}>
              <p className="text-sm text-muted-foreground mb-4">{h.description}</p>
              <div className="h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(value: number, name: string) =>
                        name === 'satisfaction' ? [`${value}%`, 'Satisfaction'] : [value, name]
                      }
                    />
                    <Bar dataKey="satisfaction" name="satisfaction" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
