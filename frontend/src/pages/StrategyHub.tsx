import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightLeft, Briefcase, Crown, FileText, Target } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { InitiativeBoard } from '@/components/business/InitiativeBoard';
import { PrioritizationMatrix } from '@/components/business/PrioritizationMatrix';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  createInitiative,
  deleteInitiative,
  listInitiatives,
  portfolioScore,
  updateInitiative,
} from '@/lib/business-storage';
import { getBusinessProfile, isBusinessPlan } from '@/lib/profile';
import { exportStrategyReport } from '@/lib/report-export';
import { getDecision, listDecisions } from '@/lib/storage';
import type { InitiativePriority, StrategicInitiative } from '@/types';
import { computeLocalSimulation } from '@/lib/simulation';

export function StrategyHub() {
  const navigate = useNavigate();
  const business = isBusinessPlan();
  const [initiatives, setInitiatives] = useState<StrategicInitiative[]>(() => listInitiatives());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const refresh = () => setInitiatives(listInitiatives());
  const selected = initiatives.find(i => i.id === selectedId) ?? null;

  if (!business) {
    return (
      <AppShell title="Strategy Hub" backTo="/dashboard">
        <main className="max-w-lg mx-auto px-4 py-16 text-center">
          <Briefcase className="h-12 w-12 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-serif font-semibold mb-2">Business plan</h2>
          <p className="text-muted-foreground mb-6">
            Prioritization matrix, initiative portfolio, trade-off analysis, and team strategy planning.
          </p>
          <Button onClick={() => navigate('/settings')}>Enable Business in Settings</Button>
        </main>
      </AppShell>
    );
  }

  const linkedDecisions = initiatives
    .filter(i => i.linkedDecisionId)
    .map(i => {
      const d = getDecision(i.linkedDecisionId!);
      if (!d || d.criteria.length === 0 || d.scenarios.length === 0) {
        return { initiative: i, bestRegret: null, bestName: null };
      }
      const sim = computeLocalSimulation(d.criteria, d.scenarios);
      const best = sim.regretScores[0];
      return { initiative: i, bestRegret: best?.regretScore ?? null, bestName: best?.name ?? null };
    });

  const topInitiatives = [...initiatives].sort((a, b) => portfolioScore(b) - portfolioScore(a)).slice(0, 3);

  return (
    <AppShell
      title="Strategy Hub"
      subtitle="Business"
      backTo="/dashboard"
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportStrategyReport(initiatives, getBusinessProfile().organizationName)}
          >
            <FileText className="h-4 w-4" /> Export PDF
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/advisor">
              <Crown className="h-4 w-4" /> Ask Advisor
            </Link>
          </Button>
        </>
      }
    >
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <p className="text-muted-foreground">
          Map initiatives, prioritize by impact vs effort, and link each to a full regret-minimization analysis.
        </p>

        <div className="grid sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Active initiatives</CardDescription>
              <CardTitle className="text-3xl font-serif">{initiatives.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Linked to decisions</CardDescription>
              <CardTitle className="text-3xl font-serif">
                {initiatives.filter(i => i.linkedDecisionId).length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>High-impact queue</CardDescription>
              <CardTitle className="text-3xl font-serif">
                {initiatives.filter(i => i.priority === 'now').length}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        <Tabs defaultValue="matrix" className="space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-1">
            <TabsTrigger value="matrix" className="gap-2">
              <Target className="h-4 w-4" /> Prioritization
            </TabsTrigger>
            <TabsTrigger value="portfolio" className="gap-2">
              <Briefcase className="h-4 w-4" /> Initiatives
            </TabsTrigger>
            <TabsTrigger value="tradeoffs" className="gap-2">
              <ArrowRightLeft className="h-4 w-4" /> Trade-offs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="matrix" className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-8 items-start">
              <PrioritizationMatrix
                initiatives={initiatives}
                selectedId={selectedId ?? undefined}
                onSelect={setSelectedId}
              />
              <Card>
                <CardHeader>
                  <CardTitle className="text-base font-serif">Quadrant guide</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-3">
                  <p><strong className="text-foreground">Top-left (high impact, low effort):</strong> Quick wins — prioritize now.</p>
                  <p><strong className="text-foreground">Top-right:</strong> Major bets — link to full scenario analysis before committing.</p>
                  <p><strong className="text-foreground">Bottom-left:</strong> Fill-ins when capacity allows.</p>
                  <p><strong className="text-foreground">Bottom-right:</strong> Deprioritize or redesign.</p>
                  {topInitiatives.length > 0 && (
                    <div className="pt-4 border-t">
                      <p className="font-medium text-foreground mb-2">Top portfolio picks</p>
                      <ul className="space-y-1">
                        {topInitiatives.map(i => (
                          <li key={i.id}>• {i.title} (score {portfolioScore(i)})</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="portfolio">
            <InitiativeBoard
              initiatives={initiatives}
              selected={selected}
              onSelect={setSelectedId}
              onUpdate={(id, patch) => {
                updateInitiative(id, patch);
                refresh();
              }}
              onDelete={id => {
                deleteInitiative(id);
                setSelectedId(null);
                refresh();
              }}
              onCreate={input => {
                createInitiative(input);
                refresh();
              }}
            />
          </TabsContent>

          <TabsContent value="tradeoffs" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-serif">Decision-linked trade-offs</CardTitle>
                <CardDescription>
                  Initiatives connected to regret analysis — compare recommended paths across your portfolio.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {linkedDecisions.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic py-8 text-center">
                    Link initiatives to decisions from the Initiatives tab or ask the Advisor to create both.
                  </p>
                ) : (
                  linkedDecisions.map(({ initiative, bestRegret, bestName }) => (
                    <div key={initiative.id} className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">{initiative.title}</p>
                        <p className="text-sm text-muted-foreground">
                          Recommended path: {bestName ?? '—'} · Regret score {bestRegret ?? '—'}
                        </p>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/workspace/${initiative.linkedDecisionId}?tab=analysis`}>
                          View analysis
                        </Link>
                      </Button>
                    </div>
                  ))
                )}
                <div className="pt-4 border-t">
                  <p className="text-sm font-medium mb-2">Available decisions to link</p>
                  <div className="flex flex-wrap gap-2">
                    {listDecisions()
                      .filter(d => d.category === 'Business' || d.status === 'active')
                      .slice(0, 6)
                      .map(d => (
                        <Button
                          key={d.id}
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            if (selected) {
                              updateInitiative(selected.id, { linkedDecisionId: d.id, status: 'active' });
                              refresh();
                            }
                          }}
                          disabled={!selected}
                        >
                          Link “{d.title.slice(0, 24)}…”
                        </Button>
                      ))}
                  </div>
                  {!selected && (
                    <p className="text-xs text-muted-foreground mt-2">Select an initiative in the Portfolio tab first.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </AppShell>
  );
}
