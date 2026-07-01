import { Link } from 'react-router-dom';
import { ArrowRight, Users, Compass, Activity, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export function Landing() {
  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-50px' },
    transition: { duration: 0.6 },
  };

  const staggerContainer = {
    initial: { opacity: 0 },
    whileInView: { opacity: 1 },
    viewport: { once: true, margin: '-50px' },
    transition: { staggerChildren: 0.1 },
  };

  const staggerItem = {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    transition: { duration: 0.5 },
  };

  return (
    <div className="min-h-screen bg-stone-50 text-navy-900 selection:bg-teal-200 selection:text-teal-900 overflow-hidden">
      {/* Navigation */}
      <nav className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between relative z-50">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-teal-500 flex items-center justify-center font-serif font-bold text-white shadow-inner">
            RM
          </div>
          <span className="font-semibold tracking-tight text-lg">Regret Minimizer</span>
        </Link>
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild className="hidden sm:inline-flex text-muted-foreground">
            <Link to="/login">Log in</Link>
          </Button>
          <Button asChild className="rounded-full bg-navy-900 hover:bg-navy-800 text-white">
            <Link to="/login">Start Free Trial</Link>
          </Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-24 md:pt-24 md:pb-32 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-teal-50 rounded-full blur-3xl opacity-60 -z-10 pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center space-y-8">
          <motion.div {...fadeIn}>
            <Badge variant="outline" className="mb-6 bg-teal-100 text-teal-800 border-teal-200 uppercase tracking-wide">
              Decision Accountability for Ambitious Professionals
            </Badge>
            <h1 className="text-5xl md:text-7xl font-serif font-medium tracking-tight leading-[1.1]">
              Commit. Check in.{' '}
              <span className="italic text-teal-600 relative whitespace-nowrap">
                Prove it worked.
                <svg
                  className="absolute w-full h-3 -bottom-1 left-0 text-teal-200 -z-10"
                  viewBox="0 0 100 10"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path d="M0 5 Q 50 10 100 5" stroke="currentColor" strokeWidth="8" fill="none" />
                </svg>
              </span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto leading-relaxed"
          >
            The only decision tool that holds you accountable — capture your prediction when you commit,
            then compare reality at 30, 90, and 365 days. Start with career crossroads.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            <Button size="lg" asChild className="rounded-full px-8 bg-teal-600 hover:bg-teal-500">
              <Link to="/login">
                Start Your Accountability Loop <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <p className="text-sm text-muted-foreground sm:hidden">7-day free trial, no credit card required.</p>
          </motion.div>
        </div>
      </section>

      {/* Problem */}
      <section className="bg-navy-900 text-white py-24 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-teal-900/30 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <motion.div {...fadeIn} className="max-w-3xl mb-16">
            <h2 className="text-3xl md:text-5xl font-serif font-medium mb-6 leading-tight">
              High-stakes decisions are paralyzing. Pros &amp; Cons lists don&apos;t work.
            </h2>
            <p className="text-navy-200 text-lg md:text-xl leading-relaxed">
              When facing career pivots, relocations, or major financial moves, the human brain struggles to
              weigh long-term probabilities against short-term fears. You need a system, not a notepad.
            </p>
          </motion.div>

          <motion.div
            variants={staggerContainer}
            initial="initial"
            whileInView="whileInView"
            className="grid md:grid-cols-3 gap-6"
          >
            {[
              {
                title: 'Cognitive Bias',
                desc: 'We overvalue what we might lose today and undervalue what we might gain tomorrow.',
              },
              {
                title: 'Opportunity Cost',
                desc: "Every path chosen kills another. Knowing the true cost of 'Option B' is critical for peace of mind.",
              },
              {
                title: 'Information Overload',
                desc: 'Too many variables (money, time, happiness, risk) make mental modeling impossible.',
              },
            ].map((item, i) => (
              <motion.div key={i} variants={staggerItem}>
                <Card className="bg-navy-800/50 border-navy-700 text-white h-full">
                  <CardHeader>
                    <CardTitle className="text-teal-400 text-xl">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-navy-200 leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Accountability Loop */}
      <section className="py-24 md:py-32 bg-white border-y">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <motion.h2 {...fadeIn} className="text-4xl font-serif font-medium mb-6">
              The Accountability Loop
            </motion.h2>
            <motion.p {...fadeIn} className="text-muted-foreground text-lg">
              Simulations help you decide. Accountability proves you chose well — and builds a dataset that helps others.
            </motion.p>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { step: '1', title: 'Model', desc: 'Compare scenarios with regret scoring — start with Stay vs. Leave.' },
              { step: '2', title: 'Commit', desc: 'Lock in your choice. We save a prediction snapshot — no take-backs on memory.' },
              { step: '3', title: 'Check in', desc: 'Review queue nudges you at 30/90 days. Log actual regret & satisfaction.' },
              { step: '4', title: 'Prove', desc: 'Decision Health shows if the model helped. Opt in to help peers like you.' },
            ].map(item => (
              <motion.div key={item.step} {...fadeIn}>
                <Card className="h-full border-teal-100">
                  <CardHeader>
                    <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-serif font-bold mb-2">
                      {item.step}
                    </div>
                    <CardTitle className="text-xl font-serif">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground leading-relaxed">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 md:py-32 bg-stone-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-20">
            <motion.h2 {...fadeIn} className="text-4xl font-serif font-medium mb-6">
              Proof Over Time
            </motion.h2>
            <motion.p {...fadeIn} className="text-muted-foreground text-lg">
              Decision Health and community outcomes — not just charts on decision day.
            </motion.p>
          </div>

          <div className="space-y-24 md:space-y-32">
            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              <motion.div {...fadeIn} className="order-2 lg:order-1">
                <Card className="rounded-3xl shadow-xl border-gray-100 overflow-hidden">
                  <CardContent className="p-8 space-y-4">
                    <div className="flex justify-between items-center p-4 rounded-xl bg-teal-50 border border-teal-100">
                      <div>
                        <p className="text-sm font-medium">Predicted regret</p>
                        <p className="text-xs text-muted-foreground">At commit · Sept 2026</p>
                      </div>
                      <p className="text-2xl font-serif text-teal-700">38</p>
                    </div>
                    <div className="flex justify-between items-center p-4 rounded-xl bg-stone-50 border">
                      <div>
                        <p className="text-sm font-medium">Actual regret (90d)</p>
                        <p className="text-xs text-muted-foreground">Outcome check-in</p>
                      </div>
                      <p className="text-2xl font-serif">35</p>
                    </div>
                    <p className="text-sm text-center text-muted-foreground">Δ 3 — model helped ✓</p>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div {...fadeIn} className="order-1 lg:order-2 space-y-6">
                <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center text-teal-600">
                  <Activity size={24} />
                </div>
                <h3 className="text-3xl font-serif font-medium">Decision Health Dashboard</h3>
                <p className="text-muted-foreground text-lg leading-relaxed">
                  Every committed decision gets a prediction snapshot. When you check back in, we compare
                  predicted vs actual regret — building trust in your process, not just a one-time analysis.
                </p>
                <ul className="space-y-3 text-foreground/80">
                  {[
                    'Review queue keeps you accountable',
                    'Portfolio tracks how often the model helped',
                    'Accuracy score improves as you log outcomes',
                  ].map(item => (
                    <li key={item} className="flex items-center gap-3">
                      <CheckCircle2 size={20} className="text-teal-500 shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>

            <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              <motion.div {...fadeIn} className="space-y-6">
                <div className="w-12 h-12 bg-stone-200 rounded-xl flex items-center justify-center">
                  <Users size={24} />
                </div>
                <h3 className="text-3xl font-serif font-medium">Community Intelligence</h3>
                <p className="text-muted-foreground text-lg leading-relaxed">
                  Tap into aggregated, anonymized outcomes from professionals who stood at your exact
                  crossroads 12, 24, or 36 months ago.
                </p>
                <ul className="space-y-3 text-foreground/80">
                  {[
                    'Match by age, industry, and risk tolerance',
                    'View median regret scores for similar paths',
                    'Learn from mitigating actions taken by others',
                  ].map(item => (
                    <li key={item} className="flex items-center gap-3">
                      <CheckCircle2 size={20} className="text-teal-500 shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
              </motion.div>
              <motion.div {...fadeIn}>
                <Card className="rounded-3xl bg-stone-100 border-stone-200">
                  <CardContent className="p-8 space-y-4">
                    <div className="bg-white p-4 rounded-xl shadow-sm border flex justify-between items-center">
                      <div>
                        <p className="text-sm font-medium">Started a Bootstrapped SaaS</p>
                        <p className="text-xs text-muted-foreground">n = 142 profiles similar to you</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-teal-600">22/100</p>
                        <p className="text-xs text-muted-foreground">Median Regret</p>
                      </div>
                    </div>
                    <div className="bg-white p-4 rounded-xl shadow-sm border flex justify-between items-center opacity-80">
                      <div>
                        <p className="text-sm font-medium">Stayed in Big Tech</p>
                        <p className="text-xs text-muted-foreground">n = 318 profiles similar to you</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-orange-500">58/100</p>
                        <p className="text-xs text-muted-foreground">Median Regret</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Reflection & Privacy */}
      <section className="bg-white border-y py-24">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-16 items-center">
          <motion.div {...fadeIn} className="space-y-8">
            <Badge variant="secondary" className="gap-1.5 py-1">
              <Compass size={14} /> The Qualitative Side
            </Badge>
            <h2 className="text-4xl font-serif font-medium leading-tight">Reflect deeply, learn continuously.</h2>
            <p className="text-muted-foreground text-lg">
              Data alone doesn&apos;t solve emotional blockages. Journaling tools help you write letters to your
              future self, outline fears, and revisit your state of mind years later.
            </p>
            <Card className="bg-teal-50 border-teal-100">
              <CardContent className="flex items-start gap-4 p-4">
                <ShieldCheck size={24} className="text-teal-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-teal-900 mb-1">Absolute Privacy Guarantee</h4>
                  <p className="text-sm text-teal-800/80">
                    Local-first architecture keeps your reflections and models on your device. You stay in
                    control.
                  </p>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98, rotate: -1 }}
            whileInView={{ opacity: 1, scale: 1, rotate: 1 }}
            viewport={{ once: true }}
          >
            <Card className="rounded-3xl shadow-2xl bg-stone-50">
              <CardHeader>
                <CardTitle className="font-serif text-2xl font-medium">A Letter to Future Me</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground font-reflect leading-relaxed text-lg italic">
                  &ldquo;If I choose the startup role, my biggest fear is the financial instability in year 2.
                  But the opportunity cost of staying comfortable feels worse. I am accepting the risk of
                  failure for the chance at autonomy. If I fail, I can live with it. If I never try, I
                  cannot.&rdquo;
                </p>
              </CardContent>
              <CardFooter className="justify-between text-sm text-muted-foreground">
                <span>Date: Sept 12, 2026</span>
                <span>Context: Career Pivot</span>
              </CardFooter>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 md:py-32 bg-stone-50">
        <div className="max-w-6xl mx-auto px-6 space-y-12">
          <motion.div {...fadeIn} className="text-center">
            <h2 className="text-4xl md:text-5xl font-serif font-medium mb-6">Invest in your trajectory.</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              From personal decisions to team strategy — pick the plan that matches your stakes.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {[
              {
                name: 'Free',
                price: '$0',
                period: 'forever',
                highlight: false,
                cta: 'Start free',
                features: [
                  '3 decision workspaces',
                  'Core regret scoring',
                  'Basic visualizations',
                  'Local-first privacy',
                ],
              },
              {
                name: 'Premium',
                price: '$24',
                period: '/ month',
                highlight: true,
                cta: 'Start 7-day trial',
                features: [
                  'Unlimited decisions',
                  'AI Decision Advisor + memory',
                  'Monte Carlo simulations',
                  'Team share links',
                  'PDF decision reports',
                ],
              },
              {
                name: 'Business',
                price: '$49',
                period: '/ month',
                highlight: false,
                cta: 'Start Business trial',
                features: [
                  'Everything in Premium',
                  'Strategy Hub & prioritization',
                  'Initiative portfolio + trade-offs',
                  'Decision + initiative in one click',
                  'Strategy PDF reports',
                ],
              },
            ].map(tier => (
              <motion.div key={tier.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
                <Card className={`rounded-3xl h-full flex flex-col ${tier.highlight ? 'shadow-xl border-teal-200 ring-2 ring-teal-500/20' : 'border-gray-200'}`}>
                  {tier.highlight && <div className="h-2 bg-teal-500" />}
                  <CardHeader className="text-center pb-2">
                    <CardTitle className="text-xl">{tier.name}</CardTitle>
                    <div className="flex items-baseline justify-center gap-1 pt-2">
                      <span className="text-4xl font-bold">{tier.price}</span>
                      <span className="text-muted-foreground text-sm">{tier.period}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <ul className="space-y-3 text-sm">
                      {tier.features.map(f => (
                        <li key={f} className="flex items-start gap-2 text-foreground/80">
                          <CheckCircle2 size={16} className="text-teal-500 shrink-0 mt-0.5" /> {f}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter className="pb-8">
                    <Button
                      size="lg"
                      className={`w-full rounded-xl ${tier.highlight ? 'bg-teal-600 hover:bg-teal-500' : 'bg-navy-900 hover:bg-navy-800'}`}
                      asChild
                    >
                      <Link to="/login">{tier.cta}</Link>
                    </Button>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">Annual billing saves 20%. Cancel anytime.</p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy-900 text-navy-200 py-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-white">
            <div className="w-6 h-6 rounded-md bg-teal-500 flex items-center justify-center font-serif font-bold text-xs">
              RM
            </div>
            <span className="font-semibold tracking-tight">Regret Minimizer</span>
          </div>
          <div className="flex gap-6 text-sm">
            <a href="#" className="hover:text-white transition-colors">
              Privacy Policy
            </a>
            <a href="#" className="hover:text-white transition-colors">
              Terms of Service
            </a>
            <a href="#" className="hover:text-white transition-colors">
              Contact
            </a>
          </div>
          <p className="text-sm text-navy-400">© 2026 Regret Minimizer. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
