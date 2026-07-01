import { useEffect, useMemo, useState } from 'react';
import type { Criterion, Scenario, SimulationResult } from '@/types';
import { computeLocalSimulation, runSimulation } from '@/lib/simulation';

export function useSimulation(criteria: Criterion[], scenarios: Scenario[]) {
  const inputKey = useMemo(
    () => JSON.stringify({ criteria, scenarios }),
    [criteria, scenarios],
  );

  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (criteria.length === 0 || scenarios.length === 0) {
      setResult(null);
      setLoading(false);
      return;
    }

    setResult(computeLocalSimulation(criteria, scenarios));

    let cancelled = false;
    setLoading(true);

    runSimulation(criteria, scenarios, 2000)
      .then(data => {
        if (!cancelled) setResult(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [inputKey, criteria, scenarios]);

  return { result, loading };
}
