const ONBOARDING_KEY = 'regret-minimizer:onboarding-v2-complete';

export const ONBOARDING_STEPS = [
  {
    title: 'Welcome to decision accountability',
    body: 'This isn\'t another pros-and-cons app. You commit to a path, check back in, and prove whether your decision process worked.',
    cta: 'Next',
  },
  {
    title: 'Start with a career crossroads',
    body: 'Most professionals begin with Stay vs. Leave — our recommended wedge. Model options, then commit when ready.',
    cta: 'Next',
  },
  {
    title: 'Commit & capture predictions',
    body: 'When you choose a path, we lock a prediction snapshot. That\'s the baseline for accountability — no rewriting history.',
    cta: 'Next',
  },
  {
    title: 'Check in on schedule',
    body: 'The Review queue nudges you at 30/90 days. Log actual regret and satisfaction — this feeds Decision Health.',
    cta: 'Next',
  },
  {
    title: 'Prove value & help peers',
    body: 'Decision Health shows model accuracy. Opt in to share anonymized outcomes and unlock community benchmarks.',
    cta: 'Get started',
  },
] as const;

export function hasCompletedOnboarding(): boolean {
  return localStorage.getItem(ONBOARDING_KEY) === '1';
}

export function completeOnboarding(): void {
  localStorage.setItem(ONBOARDING_KEY, '1');
}

export function resetOnboarding(): void {
  localStorage.removeItem(ONBOARDING_KEY);
}
