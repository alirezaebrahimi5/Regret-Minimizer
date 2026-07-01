import React, { useMemo, useState } from 'react';
import { Criterion, Scenario, SimulationResult } from '../types';
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, AreaChart, Area, Cell,
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import {
  BarChart2, Activity, Target, ArrowRightLeft, Table2,
  CheckCircle2, AlertTriangle, Network, RefreshCw, CloudOff,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface Props {
  scenarios: Scenario[];
  criteria: Criterion[];
  result: SimulationResult | null;
  loading?: boolean;
  focusScenarioId?: string;
}

const COLORS = ['#14b8a6', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6', '#10b981'];

export function SimulationResults({
  scenarios,
  criteria,
  result,
  loading = false,
  focusScenarioId,
}: Props) {
  const [activeTab, setActiveTab] = useState<
    'summary' | 'monte-carlo' | 'sensitivity' | 'trade-offs' | 'matrix'
  >('summary');

  const hasData = criteria.length > 0 && scenarios.length >= 1;

  const chartKey = useMemo(
    () => JSON.stringify({ criteria, scenarios, best: result?.bestOptionId }),
    [criteria, scenarios, result?.bestOptionId],
  );

  const radarData = useMemo(() => {
    return criteria.map(c => {
      const point: Record<string, string | number> = { criterion: c.name || 'Unnamed' };
      scenarios.forEach(s => {
        point[s.id] = s.scores[c.id] ?? 0;
      });
      return point;
    });
  }, [criteria, scenarios]);

  const matrixData = useMemo(() => {
    return criteria.map(c => {
      const row: Record<string, string | number> = { factor: c.name, weight: c.weight };
      scenarios.forEach(s => {
        row[s.id] = s.scores[c.id] ?? 0;
      });
      return row;
    });
  }, [criteria, scenarios]);

  const monteCarloChartData = useMemo(() => {
    if (!result?.monteCarloData) return [];
    const data = result.monteCarloData;
    const allScores = new Set<number>();
    Object.values(data).forEach((points: { score: number; density: number }[]) =>
      points.forEach(p => allScores.add(p.score)),
    );
    return Array.from(allScores)
      .sort((a, b) => a - b)
      .map(score => {
        const point: Record<string, number> = { score };
        scenarios.forEach(s => {
          const match = result.monteCarloData[s.id]?.find(p => p.score === score);
          point[s.id] = match?.density ?? 0;
        });
        return point;
      });
  }, [result, scenarios]);

  const regretScores = result?.regretScores ?? [];
  const bestOption = regretScores[0] ?? null;
  const sensitivityData = result?.sensitivity ?? [];
  const tradeOffs = result?.tradeOffs ?? [];

  if (!hasData) {
    return (
      <Card className="min-h-[400px] flex flex-col items-center justify-center text-center">
        <CardContent className="py-12">
          <Network size={48} className="text-muted-foreground/30 mx-auto mb-4" />
          <CardTitle className="font-serif mb-1">Awaiting data</CardTitle>
          <CardDescription className="max-w-xs mx-auto">
            Define factors and rate your scenarios in Setup to unlock analysis.
          </CardDescription>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <CardTitle className="font-serif text-xl">Analysis Engine</CardTitle>
            {focusScenarioId && (
              <p className="text-xs text-primary mt-1">
                Focusing: {scenarios.find(s => s.id === focusScenarioId)?.name ?? 'selected scenario'}
              </p>
            )}
            <CardDescription className="mt-1 flex items-center gap-2 flex-wrap">
              Multi-dimensional modeling of your potential outcomes
              {loading && (
                <span className="inline-flex items-center gap-1 text-primary">
                  <RefreshCw size={14} className="animate-spin" /> Running simulation…
                </span>
              )}
              {!loading && result?.source === 'local' && (
                <span className="inline-flex items-center gap-1 text-amber-600 text-xs">
                  <CloudOff size={14} /> Offline mode — connect API for Monte Carlo runs
                </span>
              )}
              {!loading && result?.source === 'api' && result.runs > 0 && (
                <span className="text-xs text-primary">{result.runs.toLocaleString()} iterations</span>
              )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs value={activeTab} onValueChange={v => setActiveTab(v as typeof activeTab)} className="space-y-6">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-muted p-1">
            <TabsTrigger value="summary" className="gap-2">
              <BarChart2 size={16} /> Summary
            </TabsTrigger>
            <TabsTrigger value="monte-carlo" className="gap-2">
              <Activity size={16} /> Probabilities
            </TabsTrigger>
            <TabsTrigger value="sensitivity" className="gap-2">
              <Target size={16} /> Sensitivity
            </TabsTrigger>
            <TabsTrigger value="trade-offs" className="gap-2">
              <ArrowRightLeft size={16} /> Trade-offs
            </TabsTrigger>
            <TabsTrigger value="matrix" className="gap-2">
              <Table2 size={16} /> Matrix
            </TabsTrigger>
          </TabsList>

          <AnimatePresence mode="wait">
            <TabsContent value="summary" className="mt-0" forceMount={activeTab === 'summary' ? true : undefined}>
              {activeTab === 'summary' && (
                <motion.div
                  key={`summary-${chartKey}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  {bestOption && (
                    <div className="bg-teal-50 border border-teal-100 rounded-xl p-4 mb-6 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-teal-800 mb-1">
                          Regret-Minimized Path
                        </p>
                        <p className="text-xl font-bold text-teal-900">{bestOption.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-teal-700">{bestOption.regretScore}</p>
                        <p className="text-xs text-teal-600">Projected Regret</p>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="min-h-[400px]">
                      <h3 className="text-sm font-semibold text-muted-foreground mb-4 text-center">
                        Comparative Regret (lower is better)
                      </h3>
                      <ResponsiveContainer key={`bar-${chartKey}`} width="100%" height={400}>
                        <BarChart data={regretScores} layout="vertical" margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                          <XAxis type="number" domain={[0, 100]} stroke="#9ca3af" fontSize={11} />
                          <YAxis dataKey="name" type="category" width={90} stroke="#4b5563" fontSize={11} />
                          <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                          <Bar dataKey="regretScore" name="Regret Score" radius={[0, 4, 4, 0]} barSize={20}>
                            {regretScores.map((_, index) => (
                              <Cell key={index} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    <div className="min-h-[400px]">
                      <h3 className="text-sm font-semibold text-muted-foreground mb-2 text-center">Factor Distribution</h3>
                      <ResponsiveContainer key={`radar-${chartKey}`} width="100%" height={400}>
                        <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
                          <PolarGrid stroke="#e5e7eb" />
                          <PolarAngleAxis dataKey="criterion" tick={{ fill: '#4b5563', fontSize: 10 }} />
                          <PolarRadiusAxis angle={30} domain={[0, 10]} tick={{ fontSize: 10 }} />
                          <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                          <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                          {scenarios.map((s, i) => (
                            <Radar
                              key={s.id}
                              name={s.name || `Option ${i + 1}`}
                              dataKey={s.id}
                              stroke={COLORS[i % COLORS.length]}
                              fill={COLORS[i % COLORS.length]}
                              fillOpacity={0.3}
                            />
                          ))}
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </motion.div>
              )}
            </TabsContent>

            <TabsContent value="monte-carlo" className="mt-0" forceMount={activeTab === 'monte-carlo' ? true : undefined}>
              {activeTab === 'monte-carlo' && (
                <motion.div key={`mc-${chartKey}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <div className="mb-4">
                    <h3 className="text-base font-semibold">Probabilistic Outcome Distribution</h3>
                    <p className="text-sm text-muted-foreground">
                      Spread of regret scores when factor realizations vary — wider curves mean more uncertainty.
                    </p>
                  </div>
                  <div className="h-[450px]">
                    <ResponsiveContainer key={`area-${chartKey}`} width="100%" height="100%">
                      <AreaChart data={monteCarloChartData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis dataKey="score" type="number" domain={[0, 100]} tickCount={11} stroke="#9ca3af" fontSize={11} />
                        <YAxis hide />
                        <Tooltip labelFormatter={label => `Regret Score: ${label}`} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px' }} />
                        {scenarios.map((s, i) => (
                          <Area
                            key={s.id}
                            type="monotone"
                            dataKey={s.id}
                            name={s.name || `Option ${i + 1}`}
                            stroke={COLORS[i % COLORS.length]}
                            fill={COLORS[i % COLORS.length]}
                            fillOpacity={0.4}
                            strokeWidth={2}
                          />
                        ))}
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  {bestOption?.p50 !== undefined && (
                    <div className="mt-4 grid sm:grid-cols-3 gap-3">
                      {regretScores.map(r => (
                        <div key={r.id} className="p-3 bg-muted/40 rounded-xl border text-sm">
                          <p className="font-medium">{r.name}</p>
                          <p className="text-muted-foreground mt-1">
                            P10–P90: {r.p10 ?? '—'} – {r.p90 ?? '—'} (median {r.p50 ?? r.regretScore})
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </TabsContent>

            <TabsContent value="sensitivity" className="mt-0" forceMount={activeTab === 'sensitivity' ? true : undefined}>
              {activeTab === 'sensitivity' && (
                <motion.div key={`sens-${chartKey}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <div className="mb-4">
                    <h3 className="text-base font-semibold">Sensitivity Analysis</h3>
                    <p className="text-sm text-muted-foreground">Factors with the largest impact on your final regret score.</p>
                  </div>
                  {sensitivityData.length > 0 && sensitivityData[0].impact === 0 ? (
                    <p className="text-muted-foreground text-sm py-12 text-center">
                      Rate scenarios differently to see sensitivity data.
                    </p>
                  ) : (
                    <div className="h-[450px]">
                      <ResponsiveContainer key={`sens-chart-${chartKey}`} width="100%" height="100%">
                        <BarChart data={sensitivityData} layout="vertical" margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                          <XAxis type="number" stroke="#9ca3af" fontSize={11} />
                          <YAxis dataKey="name" type="category" width={120} stroke="#4b5563" fontSize={11} />
                          <Tooltip formatter={(value: number) => [value.toFixed(1), 'Impact']} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                          <Bar dataKey="impact" name="Impact Variance" fill="#14b8a6" radius={[0, 4, 4, 0]} barSize={24}>
                            {sensitivityData.map((_, index) => (
                              <Cell key={index} fill={index === 0 ? '#14b8a6' : '#94a3b8'} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                  {sensitivityData[0]?.impact > 0 && (
                    <div className="mt-4 p-4 bg-teal-50 rounded-xl text-sm text-teal-800 border border-teal-100">
                      Your decision is highly sensitive to <strong>{sensitivityData[0].name}</strong>. Build contingencies around how this factor plays out in reality.
                    </div>
                  )}
                </motion.div>
              )}
            </TabsContent>

            <TabsContent value="trade-offs" className="mt-0" forceMount={activeTab === 'trade-offs' ? true : undefined}>
              {activeTab === 'trade-offs' && (
                <motion.div key={`to-${chartKey}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <div className="mb-4">
                    <h3 className="text-base font-semibold">Trade-offs Analysis</h3>
                    <p className="text-sm text-muted-foreground">
                      Comparing alternatives to {bestOption?.name ?? 'the recommended path'}.
                    </p>
                  </div>
                  {tradeOffs.length === 0 ? (
                    <p className="text-muted-foreground text-sm py-12 text-center">Add more scenarios to see trade-offs.</p>
                  ) : (
                    <div className="space-y-4">
                      {tradeOffs.map((t, idx) => (
                        <div key={idx} className="border border-border shadow-sm rounded-xl p-4">
                          <h4 className="font-semibold mb-3 text-sm">If you choose {t.name} instead:</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-100">
                              <div className="flex items-center gap-2 mb-2 text-emerald-800 text-xs font-semibold uppercase">
                                <CheckCircle2 size={14} /> You Gain
                              </div>
                              {t.gains.length > 0 ? (
                                <ul className="space-y-1">
                                  {t.gains.map((g, i) => (
                                    <li key={i} className="text-sm text-emerald-900 flex justify-between">
                                      <span>{g.factor}</span>
                                      <span className="text-emerald-600 font-medium">+{g.diff.toFixed(1)}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-xs text-muted-foreground italic">No significant gains.</p>
                              )}
                            </div>
                            <div className="bg-rose-50/50 p-3 rounded-lg border border-rose-100">
                              <div className="flex items-center gap-2 mb-2 text-rose-800 text-xs font-semibold uppercase">
                                <AlertTriangle size={14} /> You Sacrifice
                              </div>
                              {t.losses.length > 0 ? (
                                <ul className="space-y-1">
                                  {t.losses.map((l, i) => (
                                    <li key={i} className="text-sm text-rose-900 flex justify-between">
                                      <span>{l.factor}</span>
                                      <span className="text-rose-600 font-medium">-{l.diff.toFixed(1)}</span>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-xs text-muted-foreground italic">No significant sacrifices.</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </TabsContent>

            <TabsContent value="matrix" className="mt-0" forceMount={activeTab === 'matrix' ? true : undefined}>
              {activeTab === 'matrix' && (
                <motion.div key={`matrix-${chartKey}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <div className="mb-4">
                    <h3 className="text-base font-semibold">Data Matrix</h3>
                    <p className="text-sm text-muted-foreground">Raw scenario scoring mapped against criteria weights.</p>
                  </div>
                  <div className="w-full overflow-x-auto border border-border rounded-xl">
                    <table className="w-full text-left border-collapse text-sm whitespace-nowrap">
                      <thead className="bg-muted/50 sticky top-0">
                        <tr>
                          <th className="p-3 border-b font-semibold">Factor</th>
                          <th className="p-3 border-b font-semibold">Weight</th>
                          {scenarios.map(s => (
                            <th key={s.id} className="p-3 border-b font-semibold">
                              {s.name || 'Unnamed'}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {matrixData.map((row, idx) => (
                          <tr key={idx} className="hover:bg-muted/30">
                            <td className="p-3 border-b font-medium">{row.factor}</td>
                            <td className="p-3 border-b text-muted-foreground">{row.weight}</td>
                            {scenarios.map(s => (
                              <td key={s.id} className="p-3 border-b">
                                {row[s.id]}
                              </td>
                            ))}
                          </tr>
                        ))}
                        <tr className="bg-muted/50 font-semibold">
                          <td className="p-3" colSpan={2}>Total Raw Score</td>
                          {scenarios.map(s => {
                            const total = regretScores.find(r => r.id === s.id)?.rawTotal ?? 0;
                            return <td key={s.id} className="p-3">{total.toFixed(1)}</td>;
                          })}
                        </tr>
                        <tr className="bg-teal-50 font-semibold text-teal-900">
                          <td className="p-3" colSpan={2}>Projected Regret</td>
                          {scenarios.map(s => {
                            const regret = regretScores.find(r => r.id === s.id)?.regretScore ?? 0;
                            return <td key={s.id} className="p-3">{regret}</td>;
                          })}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </motion.div>
              )}
            </TabsContent>
          </AnimatePresence>
        </Tabs>
      </CardContent>
    </Card>
  );
}
