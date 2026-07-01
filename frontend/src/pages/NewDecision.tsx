import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Crown, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  DECISION_TEMPLATES,
  createBlankDecision,
  createDecisionFromTemplate,
  type DecisionTemplate,
} from '@/lib/templates';
import { saveDecision } from '@/lib/storage';
import { trackEvent } from '@/lib/metrics';
import {
  canCreateDecisionLocal,
  FREE_DECISION_LIMIT,
  planLimitMessage,
  PlanLimitError,
} from '@/lib/plan-limits';
import type { DecisionCategory } from '@/types';
import { Alert, AlertDescription } from '@/components/ui/alert';

const STEPS = ['Category', 'Template', 'Confirm'] as const;
const BLANK_CATEGORIES: DecisionCategory[] = [
  'Career',
  'Finance',
  'Relocation',
  'Family',
  'Health',
  'Business',
  'Other',
];

export function NewDecision() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const templateId = searchParams.get('template');
  const wedgeTemplate = templateId ? DECISION_TEMPLATES.find(t => t.id === templateId) : null;

  const [step, setStep] = useState(wedgeTemplate ? 2 : 0);
  const [category, setCategory] = useState<DecisionCategory>(wedgeTemplate?.category ?? 'Career');
  const [selectedTemplate, setSelectedTemplate] = useState<DecisionTemplate | null>(wedgeTemplate);
  const [useBlank, setUseBlank] = useState(false);
  const [limitError, setLimitError] = useState<string | null>(null);
  const atLimit = !canCreateDecisionLocal();

  useEffect(() => {
    if (wedgeTemplate) {
      trackEvent('career_wedge_started', { template: wedgeTemplate.id });
    }
  }, [wedgeTemplate]);

  const templatesForCategory = DECISION_TEMPLATES.filter(t => t.category === category);
  const progress = ((step + 1) / STEPS.length) * 100;

  const finish = () => {
    setLimitError(null);
    try {
      const decision = saveDecision(
        useBlank || !selectedTemplate
          ? createBlankDecision(category)
          : createDecisionFromTemplate(selectedTemplate),
      );
      trackEvent('decision_created', { category: decision.category });
      navigate(`/workspace/${decision.id}`);
    } catch (e) {
      if (e instanceof PlanLimitError) {
        setLimitError(e.message);
        return;
      }
      throw e;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <Button variant="ghost" asChild className="mb-6">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
        </Button>

        <div className="mb-8">
          <h1 className="text-3xl font-serif font-semibold mb-2">
            {wedgeTemplate ? 'Career accountability decision' : 'New Decision'}
          </h1>
          <p className="text-muted-foreground">
            {wedgeTemplate
              ? 'Our recommended starting point — commit, then check back in 30 days.'
              : `Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}
          </p>
          <Progress value={progress} className="mt-4 h-2" />
        </div>

        {(atLimit || limitError) && (
          <Alert variant="destructive" className="mb-6">
            <Crown className="h-4 w-4" />
            <AlertDescription>
              {limitError ?? `Free plan includes ${FREE_DECISION_LIMIT} decision workspaces. ${planLimitMessage()}.`}
              {' '}
              <Link to="/settings" className="underline font-medium">Upgrade to Premium</Link> for unlimited decisions.
            </AlertDescription>
          </Alert>
        )}

        {step === 0 && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground mb-4">What area of life is this decision about?</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {BLANK_CATEGORIES.map(cat => (
                <Button
                  key={cat}
                  variant={category === cat ? 'default' : 'outline'}
                  className="h-auto py-4"
                  onClick={() => {
                    setCategory(cat);
                    setSelectedTemplate(null);
                    setUseBlank(false);
                  }}
                >
                  {cat}
                </Button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            {templatesForCategory.length > 0 ? (
              templatesForCategory.map(template => (
                <Card
                  key={template.id}
                  className={`cursor-pointer transition-colors ${
                    selectedTemplate?.id === template.id ? 'border-primary bg-accent/40' : 'hover:border-primary/40'
                  }`}
                  onClick={() => {
                    setSelectedTemplate(template);
                    setUseBlank(false);
                  }}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-base">{template.title}</CardTitle>
                      <Sparkles className="h-4 w-4 text-primary shrink-0" />
                    </div>
                    <CardDescription>{template.description}</CardDescription>
                  </CardHeader>
                </Card>
              ))
            ) : (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground text-sm">
                  No templates for {category} yet — start blank below.
                </CardContent>
              </Card>
            )}
            <Button
              variant={useBlank ? 'default' : 'outline'}
              className="w-full"
              onClick={() => {
                setUseBlank(true);
                setSelectedTemplate(null);
              }}
            >
              Start blank in {category}
            </Button>
          </div>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="font-serif">Ready to model</CardTitle>
              <CardDescription>
                {useBlank || !selectedTemplate
                  ? `Blank ${category} decision with default factors and two scenarios.`
                  : `"${selectedTemplate.title}" with ${selectedTemplate.criteria.length} factors and ${selectedTemplate.scenarios.length} scenarios.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-primary" /> Saved locally on your device
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-primary" /> Monte Carlo analysis when API is available
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-primary" /> Journal & mood tracking included
                </li>
              </ul>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-between mt-8">
          <Button variant="outline" onClick={() => setStep(s => Math.max(0, s - 1))} disabled={step === 0}>
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep(s => s + 1)}>
              Continue <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={finish} disabled={atLimit}>
              Open workspace <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
