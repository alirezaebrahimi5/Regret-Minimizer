import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Archive, Download, FileText, Save, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ApiStatusBadge } from '@/components/ApiStatusBadge';
import { CommitDecisionPanel } from '@/components/CommitDecisionPanel';
import { CommunityInsights } from '@/components/CommunityInsights';
import { CriteriaBuilder } from '@/components/CriteriaBuilder';
import { InsightsPanel } from '@/components/InsightsPanel';
import { MitigationsPanel } from '@/components/MitigationsPanel';
import { MoodCheckIn } from '@/components/MoodCheckIn';
import { OutcomeTracker } from '@/components/OutcomeTracker';
import { OverviewPanel } from '@/components/OverviewPanel';
import { ReflectionPrompts } from '@/components/ReflectionPrompts';
import { ScenarioBuilder } from '@/components/ScenarioBuilder';
import { ScenarioSidebar } from '@/components/ScenarioSidebar';
import { SimulationResults } from '@/components/SimulationResults';
import { TimelineView } from '@/components/TimelineView';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { usePersistDecision } from '@/hooks/usePersistDecision';
import { useSimulation } from '@/hooks/useSimulation';
import { ShareDecisionPanel } from '@/components/ShareDecisionPanel';
import { buildPredictionSnapshot, computeDecisionProgress, exportDecisionJson } from '@/lib/decision-logic';
import { trackEvent } from '@/lib/metrics';
import { exportDecisionReport } from '@/lib/report-export';
import { archiveDecision, cleanScenarioScores, deleteDecision, getDecision } from '@/lib/storage';
import type { Decision, DecisionCategory } from '@/types';
import { STATUS_LABELS } from '@/types';

const CATEGORIES: DecisionCategory[] = [
  'Career', 'Finance', 'Relocation', 'Family', 'Health', 'Business', 'Other',
];

const WORKSPACE_TABS = [
  'overview', 'setup', 'analysis', 'timeline', 'insights', 'mitigations', 'journal', 'community',
] as const;

export function Workspace() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') ?? 'overview';

  const [loaded, setLoaded] = useState<Decision | null>(null);
  const { decision, persist, saveStatus } = usePersistDecision(loaded);
  const [activeScenarioId, setActiveScenarioId] = useState<string>();

  useEffect(() => {
    if (!id) {
      navigate('/decisions/new', { replace: true });
      return;
    }
    const d = getDecision(id);
    if (!d) {
      navigate('/decisions/new', { replace: true });
      return;
    }
    setLoaded(d);
    setActiveScenarioId(d.chosenScenarioId ?? d.scenarios[0]?.id);
  }, [id, navigate]);

  const { result: simulation, loading: simLoading } = useSimulation(
    decision?.criteria ?? [],
    decision?.scenarios ?? [],
  );

  const progress = useMemo(() => (decision ? computeDecisionProgress(decision) : 0), [decision]);

  const baseRegretById = useMemo(() => {
    const map: Record<string, number> = {};
    simulation?.regretScores.forEach(r => { map[r.id] = r.regretScore; });
    return map;
  }, [simulation]);

  const setTab = (value: string) => {
    setSearchParams({ tab: value }, { replace: true });
  };

  const handleCommit = (scenarioId: string) => {
    if (!decision || !simulation) return;
    persist({
      ...decision,
      chosenScenarioId: scenarioId,
      decidedAt: new Date().toISOString(),
      status: 'decided',
      reviewDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
      predictionSnapshot: buildPredictionSnapshot(decision, simulation, scenarioId),
    });
    trackEvent('decision_committed', { decision_id: decision.id });
    setActiveScenarioId(scenarioId);
  };

  const handleUndoCommit = () => {
    if (!decision) return;
    persist({
      ...decision,
      chosenScenarioId: undefined,
      decidedAt: undefined,
      predictionSnapshot: undefined,
      status: 'active',
    });
  };

  const handleDelete = () => {
    if (!decision || !confirm('Delete this decision permanently?')) return;
    deleteDecision(decision.id);
    navigate('/dashboard');
  };

  const handleArchive = () => {
    if (!decision) return;
    archiveDecision(decision.id);
    navigate('/dashboard');
  };

  if (!decision) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
        Loading workspace…
      </div>
    );
  }

  return (
    <AppShell
      dark
      title={decision.title}
      subtitle={`${decision.category} · ${STATUS_LABELS[decision.status]}`}
      backTo="/dashboard"
      actions={
        <>
          <ApiStatusBadge />
          <span className="text-xs text-teal-400 hidden md:flex items-center gap-1">
            <Save className="h-3.5 w-3.5" />
            {saveStatus === 'saved' ? 'Saved' : 'Saving…'}
          </span>
          <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10" onClick={() => exportDecisionReport(decision)} aria-label="Export PDF">
            <FileText className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10" onClick={() => exportDecisionJson(decision)} aria-label="Export">
            <Download className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10" onClick={handleArchive} aria-label="Archive">
            <Archive className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="text-white/70 hover:text-white hover:bg-white/10" onClick={handleDelete} aria-label="Delete">
            <Trash2 className="h-4 w-4" />
          </Button>
        </>
      }
    >
      <div className="bg-background flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Mobile scenario picker */}
          <div className="lg:hidden mb-4">
            <ScenarioSidebar
              scenarios={decision.scenarios}
              result={simulation}
              progress={progress}
              activeScenarioId={activeScenarioId}
              onSelectScenario={setActiveScenarioId}
            />
          </div>

          <Tabs value={tab} onValueChange={setTab} className="space-y-6">
            <TabsList className="flex flex-wrap h-auto gap-1 bg-muted p-1 w-full">
              {WORKSPACE_TABS.map(t => (
                <TabsTrigger key={t} value={t} className="capitalize text-xs sm:text-sm">
                  {t}
                </TabsTrigger>
              ))}
            </TabsList>

            <div className="grid lg:grid-cols-[240px_1fr] gap-6">
              <aside className="hidden lg:block">
                <ScenarioSidebar
                  scenarios={decision.scenarios}
                  result={simulation}
                  progress={progress}
                  activeScenarioId={activeScenarioId}
                  onSelectScenario={setActiveScenarioId}
                />
              </aside>

              <div className="min-w-0 space-y-6">
                <TabsContent value="overview" className="mt-0 space-y-6">
                  <OverviewPanel decision={decision} result={simulation} />
                  <ShareDecisionPanel decision={decision} />
                  <CommitDecisionPanel
                    decision={decision}
                    simulation={simulation}
                    onCommit={handleCommit}
                    onUndoCommit={handleUndoCommit}
                  />
                </TabsContent>

                <TabsContent value="setup" className="mt-0 space-y-6">
                  <div className="space-y-4 max-w-3xl">
                    <Input
                      value={decision.title}
                      onChange={e => persist({ ...decision, title: e.target.value })}
                      className="text-2xl font-serif font-semibold border-0 px-0 focus-visible:ring-0 h-auto"
                      placeholder="What decision are you facing?"
                    />
                    <Textarea
                      value={decision.context}
                      onChange={e => persist({ ...decision, context: e.target.value })}
                      placeholder="Add context — stakes, timeline, fears, constraints…"
                      className="font-reflect min-h-[100px]"
                    />
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Label htmlFor="category">Category</Label>
                        <Select value={decision.category} onValueChange={v => persist({ ...decision, category: v as DecisionCategory })}>
                          <SelectTrigger id="category" className="w-[160px]"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center gap-2">
                        <Label htmlFor="review">Review date</Label>
                        <Input
                          id="review"
                          type="date"
                          className="w-auto"
                          value={decision.reviewDate ?? ''}
                          onChange={e => persist({ ...decision, reviewDate: e.target.value || undefined })}
                        />
                      </div>
                      <Badge variant="secondary">{STATUS_LABELS[decision.status]}</Badge>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    <CriteriaBuilder
                      criteria={decision.criteria}
                      onChange={criteria => {
                        const cleaned = cleanScenarioScores(decision.scenarios, criteria.map(c => c.id));
                        persist({ ...decision, criteria, scenarios: cleaned });
                      }}
                    />
                    <ScenarioBuilder
                      scenarios={decision.scenarios}
                      criteria={decision.criteria}
                      onChange={scenarios => persist({ ...decision, scenarios })}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="analysis" className="mt-0">
                  <SimulationResults
                    scenarios={decision.scenarios}
                    criteria={decision.criteria}
                    result={simulation}
                    loading={simLoading}
                    focusScenarioId={activeScenarioId}
                  />
                </TabsContent>

                <TabsContent value="timeline" className="mt-0">
                  <TimelineView criteria={decision.criteria} scenarios={decision.scenarios} baseRegretById={baseRegretById} />
                </TabsContent>

                <TabsContent value="insights" className="mt-0">
                  {simulation ? <InsightsPanel decision={decision} result={simulation} /> : (
                    <p className="text-muted-foreground text-sm">Complete setup to generate insights.</p>
                  )}
                </TabsContent>

                <TabsContent value="mitigations" className="mt-0">
                  {simulation ? (
                    <MitigationsPanel decision={decision} result={simulation} focusScenarioId={activeScenarioId} />
                  ) : (
                    <p className="text-muted-foreground text-sm">Complete setup to see mitigations.</p>
                  )}
                </TabsContent>

                <TabsContent value="journal" className="mt-0 space-y-6">
                  <div className="grid lg:grid-cols-2 gap-6">
                    <div>
                      <Label className="mb-2 block font-serif text-lg">Letter to Your Future Self</Label>
                      <Textarea
                        value={decision.journalEntry}
                        onChange={e => persist({ ...decision, journalEntry: e.target.value })}
                        className="font-reflect min-h-[200px]"
                        placeholder="If I choose this path, my biggest fear is…"
                      />
                    </div>
                    <ReflectionPrompts
                      onInsert={prompt => persist({
                        ...decision,
                        journalEntry: decision.journalEntry
                          ? `${decision.journalEntry}\n\n${prompt}\n`
                          : `${prompt}\n`,
                      })}
                    />
                  </div>
                  <MoodCheckIn decision={decision} onChange={persist} />
                  <OutcomeTracker decision={decision} onChange={persist} />
                </TabsContent>

                <TabsContent value="community" className="mt-0">
                  <CommunityInsights scenarios={decision.scenarios} category={decision.category} />
                </TabsContent>
              </div>
            </div>
          </Tabs>
        </div>
      </div>
    </AppShell>
  );
}
