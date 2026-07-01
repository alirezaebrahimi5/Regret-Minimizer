import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Clock, Copy, Folder, HeartPulse, MessageSquare, Plus, Search, Sparkles, Target, Users, BarChart3, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ApiStatusBadge } from '@/components/ApiStatusBadge';
import { SyncStatusBadge } from '@/components/SyncStatusBadge';
import { SyncConflictPanel } from '@/components/SyncConflictPanel';
import { EncryptionUnlockBanner } from '@/components/EncryptionUnlockBanner';
import { AccountabilityHero } from '@/components/AccountabilityHero';
import { OnboardingTour } from '@/components/OnboardingTour';
import { Badge, regretBadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import {
  duplicateDecision,
  formatRelativeTime,
  getRecentReflections,
  getUpcomingReviews,
  listDecisions,
  migrateLegacyStorage,
} from '@/lib/storage';
import { isBusinessPlan, isPremiumOrAbove } from '@/lib/profile';
import { isAuthenticated, isAdmin } from '@/lib/auth';
import { computeAccountabilitySnapshot } from '@/lib/accountability';
import { planLimitMessage, canCreateDecisionLocal } from '@/lib/plan-limits';
import { fullSync } from '@/lib/sync';
import { countOverdueReviews } from '@/lib/review-queue';
import { STATUS_LABELS, type DecisionCategory, type DecisionStatus, type DecisionSummary } from '@/types';

const CATEGORIES: Array<DecisionCategory | 'All'> = [
  'All', 'Career', 'Finance', 'Relocation', 'Family', 'Health', 'Business', 'Other',
];

const STATUSES: Array<DecisionStatus | 'all'> = ['all', 'active', 'decided', 'draft', 'archived'];

export function Dashboard() {
  const navigate = useNavigate();
  const [decisions, setDecisions] = useState<DecisionSummary[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<DecisionCategory | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<DecisionStatus | 'all'>('all');
  const [search, setSearch] = useState('');

  const refresh = () => setDecisions(listDecisions());

  useEffect(() => {
    migrateLegacyStorage();
    refresh();
    if (isAuthenticated()) {
      void fullSync().then(refresh);
    }
  }, []);

  const filtered = useMemo(() => {
    return decisions.filter(d => {
      if (categoryFilter !== 'All' && d.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (search.trim() && !d.title.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [decisions, categoryFilter, statusFilter, search]);

  const activeDecisions = decisions.filter(d => d.status === 'active' || d.status === 'decided');
  const avgProgress = decisions.length
    ? Math.round(decisions.reduce((s, d) => s + d.progress, 0) / decisions.length)
    : 0;
  const lowRegretCount = decisions.filter(d => d.regretScore !== null && d.regretScore <= 35).length;
  const reflections = getRecentReflections(4);
  const upcomingReviews = getUpcomingReviews(14);
  const overdueReviewCount = countOverdueReviews();
  const premium = isPremiumOrAbove();
  const business = isBusinessPlan();

  const accountability = useMemo(() => computeAccountabilitySnapshot(), [decisions, overdueReviewCount]);

  return (
    <AppShell
      title="Accountability Hub"
      actions={
        <>
          <ApiStatusBadge />
          <SyncStatusBadge />
          {isAdmin() && (
            <Button variant="outline" size="sm" onClick={() => navigate('/admin')}>
              <ShieldCheck className="h-4 w-4" /> Admin
            </Button>
          )}
          {premium && (
            <Button variant="outline" size="sm" onClick={() => navigate('/team')}>
              <Users className="h-4 w-4" /> Team
            </Button>
          )}
          {premium && (
            <Button variant="outline" size="sm" onClick={() => navigate('/advisor')}>
              <MessageSquare className="h-4 w-4" /> Advisor
            </Button>
          )}
          {business && (
            <Button variant="outline" size="sm" onClick={() => navigate('/strategy')}>
              <Target className="h-4 w-4" /> Strategy
            </Button>
          )}
          <Button onClick={() => navigate('/decisions/new')} size="sm">
            <Plus className="h-4 w-4" /> New Decision
          </Button>
        </>
      }
    >
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        <OnboardingTour />
        <p className="text-muted-foreground mb-6">
          Commit to paths, check back in, and prove the model helped — your private accountability system.
          {!canCreateDecisionLocal() && (
            <span className="block mt-1 text-amber-700">{planLimitMessage()} — upgrade for unlimited.</span>
          )}
        </p>

        <SyncConflictPanel />
        <EncryptionUnlockBanner />

        <AccountabilityHero snapshot={accountability} />

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <Card
            className="border-primary/20 bg-accent/30 cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => navigate('/portfolio')}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-serif flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" /> Portfolio
              </CardTitle>
              <CardDescription>
                Cross-decision proof — how often the model helped you.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card
            className="border-primary/20 bg-accent/30 cursor-pointer hover:border-primary/40 transition-colors"
            onClick={() => navigate('/decision-health')}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-serif flex items-center gap-2">
                <HeartPulse className="h-4 w-4 text-primary" /> Decision Health
              </CardTitle>
              <CardDescription>
                See if predictions matched reality — proof the model helped over time.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card
            className={`cursor-pointer hover:border-primary/40 transition-colors ${overdueReviewCount > 0 ? 'border-destructive/40 bg-destructive/5' : 'border-primary/20 bg-accent/30'}`}
            onClick={() => navigate('/reviews')}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-serif flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" /> Review queue
                {overdueReviewCount > 0 && (
                  <Badge variant="destructive" className="text-xs">{overdueReviewCount} overdue</Badge>
                )}
              </CardTitle>
              <CardDescription>
                Scheduled reviews and outcome check-ins — stay accountable.
              </CardDescription>
            </CardHeader>
          </Card>
          {premium && (
            <Card
              className="border-primary/20 bg-accent/30 cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => navigate('/advisor')}
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-serif flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary" /> Decision Advisor
                </CardTitle>
                <CardDescription>
                  Chat with your AI coach — auto-create decisions, save memory, review history.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
          {business && (
            <Card
              className="border-primary/20 bg-accent/30 cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => navigate('/strategy')}
            >
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-serif flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" /> Strategy Hub
                </CardTitle>
                <CardDescription>
                  Prioritization matrix, initiative portfolio, and portfolio trade-off analysis.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>

        <Separator className="my-8" />
        <h2 className="text-lg font-serif font-medium mb-4">Your decisions</h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total decisions</CardDescription>
              <CardTitle className="text-3xl font-serif">{decisions.length}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 text-xs text-muted-foreground">
              {activeDecisions.length} active or decided
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Avg. completion</CardDescription>
              <CardTitle className="text-3xl font-serif">{avgProgress}%</CardTitle>
            </CardHeader>
            <CardContent className="pt-0"><Progress value={avgProgress} className="h-1.5" /></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Low-regret paths</CardDescription>
              <CardTitle className="text-3xl font-serif">{lowRegretCount}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {upcomingReviews.length > 0 && (
          <Card className="mb-6 border-primary/20 bg-accent/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="h-4 w-4" /> Upcoming reviews
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {upcomingReviews.map(d => (
                <Link key={d.id} to={`/workspace/${d.id}?tab=journal`} className="flex justify-between text-sm hover:text-primary">
                  <span>{d.title}</span>
                  <span className="text-muted-foreground">{d.reviewDate && new Date(d.reviewDate).toLocaleDateString()}</span>
                </Link>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search decisions…"
              className="pl-9"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-3">
          {STATUSES.map(s => (
            <Button
              key={s}
              variant={statusFilter === s ? 'default' : 'outline'}
              size="sm"
              className="rounded-full capitalize"
              onClick={() => setStatusFilter(s)}
            >
              {s === 'all' ? 'All statuses' : STATUS_LABELS[s]}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-6">
          {CATEGORIES.map(cat => (
            <Button
              key={cat}
              variant={categoryFilter === cat ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCategoryFilter(cat)}
              className="rounded-full"
            >
              {cat}
            </Button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <Sparkles className="mx-auto text-primary mb-4 h-8 w-8" />
              <CardTitle className="font-serif mb-2">No decisions found</CardTitle>
              <CardDescription className="mb-6 max-w-md mx-auto">
                {decisions.length === 0
                  ? 'Start with a smart template — job change, relocation, buy vs rent, and more.'
                  : 'Try adjusting your filters or search term.'}
              </CardDescription>
              <Button onClick={() => navigate('/decisions/new')}>Create a decision</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(decision => (
              <div key={decision.id} className="group">
                <Link to={`/workspace/${decision.id}`} className="block h-full">
                  <Card className="h-full transition-colors hover:border-primary/50 hover:shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <Badge variant="secondary" className="gap-1">
                          <Folder className="h-3 w-3" /> {decision.category}
                        </Badge>
                        <div className="flex gap-1">
                          <Badge variant="outline" className="text-xs">{STATUS_LABELS[decision.status]}</Badge>
                          <Badge variant={regretBadgeVariant(decision.regretScore)}>
                            {decision.regretScore !== null ? decision.regretScore : '—'}
                          </Badge>
                        </div>
                      </div>
                      <CardTitle className="text-lg leading-snug group-hover:text-primary transition-colors">
                        {decision.title}
                      </CardTitle>
                      {decision.chosenScenarioName && (
                        <CardDescription className="text-xs">Chose: {decision.chosenScenarioName}</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent>
                      <Progress value={decision.progress} className="h-1 mb-3" />
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock className="h-3.5 w-3.5" />
                          Updated {formatRelativeTime(decision.updatedAt)}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 opacity-0 group-hover:opacity-100 shrink-0"
                          onClick={e => {
                            e.preventDefault();
                            e.stopPropagation();
                            duplicateDecision(decision.id);
                            refresh();
                          }}
                          aria-label="Duplicate decision"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            ))}
          </div>
        )}

        {reflections.length > 0 && (
          <>
            <Separator className="my-10" />
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-serif">Recent reflections</CardTitle>
                <CardDescription>Your latest mood check-ins, journal updates, and outcome logs.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {reflections.map((r, i) => (
                  <Link
                    key={`${r.decisionId}-${i}`}
                    to={`/workspace/${r.decisionId}?tab=journal`}
                    className="block p-3 rounded-lg border hover:border-primary/40 transition-colors"
                  >
                    <div className="flex justify-between text-xs text-muted-foreground mb-1">
                      <span>{r.decisionTitle} · {r.type}</span>
                      <span>{formatRelativeTime(r.createdAt)}</span>
                    </div>
                    <p className="text-sm font-reflect line-clamp-2">{r.preview}</p>
                  </Link>
                ))}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </AppShell>
  );
}
