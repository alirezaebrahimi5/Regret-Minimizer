import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  ONBOARDING_STEPS,
  completeOnboarding,
  hasCompletedOnboarding,
} from '@/lib/onboarding';
import { trackEvent } from '@/lib/metrics';

export function OnboardingTour() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(!hasCompletedOnboarding());
  const [step, setStep] = useState(0);

  useEffect(() => {
    setOpen(!hasCompletedOnboarding());
  }, []);

  if (!open) return null;

  const current = ONBOARDING_STEPS[step];
  const progress = ((step + 1) / ONBOARDING_STEPS.length) * 100;
  const isLast = step === ONBOARDING_STEPS.length - 1;

  const finish = () => {
    completeOnboarding();
    trackEvent('onboarding_completed');
    setOpen(false);
  };

  const next = () => {
    if (isLast) {
      finish();
      return;
    }
    setStep(s => s + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50">
      <Card className="w-full max-w-md shadow-xl relative">
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 h-8 w-8"
          onClick={finish}
          aria-label="Skip tour"
        >
          <X className="h-4 w-4" />
        </Button>
        <CardHeader>
          <div className="flex items-center gap-2 text-primary mb-1">
            <Sparkles className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wide">
              Step {step + 1} of {ONBOARDING_STEPS.length}
            </span>
          </div>
          <CardTitle className="font-serif text-xl pr-8">{current.title}</CardTitle>
          <CardDescription className="text-base leading-relaxed">{current.body}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={progress} className="h-1.5" />
          <div className="flex flex-wrap gap-2 justify-between">
            <Button variant="ghost" size="sm" onClick={finish}>
              Skip
            </Button>
            <div className="flex gap-2">
              {step > 0 && (
                <Button variant="outline" size="sm" onClick={() => setStep(s => s - 1)}>
                  Back
                </Button>
              )}
              {isLast ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => navigate('/decisions/new?template=job-change')}>
                    Career decision
                  </Button>
                  <Button size="sm" onClick={finish}>
                    {current.cta}
                  </Button>
                </>
              ) : (
                <Button size="sm" onClick={next}>
                  {current.cta}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
