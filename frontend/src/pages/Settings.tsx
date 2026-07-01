import { useEffect, useRef, useState } from 'react';
import { Upload, Download, Trash2, Shield, Crown, Brain, Briefcase, CreditCard, Cloud, LockKeyhole, Users, ShieldCheck, Mail } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  deleteAllDecisions,
  exportAllDecisionsJson,
  getAllDecisions,
  importDecisionsFromJson,
} from '@/lib/storage';
import {
  getBusinessProfile,
  getUserProfile,
  listMemory,
  removeMemory,
  saveBusinessProfile,
  saveUserProfile,
} from '@/lib/profile';
import { clearSession, getSession, isAdmin } from '@/lib/auth';
import { fetchMe } from '@/lib/auth-api';
import { fullSync, hasPendingSync } from '@/lib/sync';
import { resetOnboarding } from '@/lib/onboarding';
import { evaluateSecurityChecklist, securityScore } from '@/lib/security-checklist';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { PlanTier } from '@/types';
import { PLAN_LABELS } from '@/types';
import { handleCheckoutReturn, startCheckout } from '@/lib/billing-api';
import { SyncStatusBadge } from '@/components/SyncStatusBadge';
import {
  disableEncryption,
  enableEncryption,
  isEncryptionEnabled,
  isEncryptionUnlocked,
  lockEncryption,
  unlockEncryption,
} from '@/lib/encryption';
import {
  exportAnonymizedOutcomesJson,
  isCommunityOptIn,
  setCommunityOptIn,
} from '@/lib/community-export';
import { updateEmailReminders } from '@/lib/reminders-api';

export function Settings() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [profile, setProfile] = useState(getUserProfile);
  const [business, setBusiness] = useState(getBusinessProfile);
  const [memory, setMemory] = useState(listMemory);
  const [checkoutLoading, setCheckoutLoading] = useState<'premium' | 'business' | null>(null);
  const [accountEmail, setAccountEmail] = useState<string | null>(getSession()?.email ?? null);
  const [encryptionPass, setEncryptionPass] = useState('');
  const [encryptionConfirm, setEncryptionConfirm] = useState('');
  const [communityOptIn, setCommunityOptInState] = useState(isCommunityOptIn());
  const [emailReminders, setEmailReminders] = useState(true);
  const [encryptionUnlocked, setEncryptionUnlocked] = useState(isEncryptionUnlocked());
  const count = getAllDecisions().length;
  const signedIn = Boolean(getSession());

  useEffect(() => {
    if (signedIn) {
      void fetchMe().then(u => {
        if (u) {
          setAccountEmail(u.email);
          if (typeof u.email_reminders_enabled === 'boolean') {
            setEmailReminders(u.email_reminders_enabled);
          }
          if (u.role) {
            const raw = localStorage.getItem('regret-minimizer:user');
            if (raw) {
              const parsed = JSON.parse(raw);
              localStorage.setItem('regret-minimizer:user', JSON.stringify({ ...parsed, role: u.role }));
            }
          }
        }
      });
      void fullSync();
    }
  }, [signedIn]);

  const securityItems = evaluateSecurityChecklist();
  const trustScore = securityScore(securityItems);

  useEffect(() => {
    const plan = handleCheckoutReturn(searchParams);
    if (plan) {
      setProfile(getUserProfile());
      setMessage({ type: 'ok', text: `Welcome to ${PLAN_LABELS[plan]}! Your plan is active.` });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const refreshMemory = () => setMemory(listMemory());

  const upgrade = async (plan: 'premium' | 'business') => {
    setCheckoutLoading(plan);
    try {
      const session = getSession();
      const result = await startCheckout(plan, session?.email ?? '');
      if (result.checkout_url) {
        if (result.mode === 'demo' || result.mode === 'mock') {
          window.location.href = result.checkout_url;
        } else {
          window.open(result.checkout_url, '_blank');
        }
      }
    } catch {
      setMessage({ type: 'err', text: 'Checkout failed. Is the API running?' });
    } finally {
      setCheckoutLoading(null);
    }
  };

  const handleImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = importDecisionsFromJson(reader.result as string);
      if (result.imported > 0) {
        setMessage({
          type: 'ok',
          text: `Imported ${result.imported} decision(s).${result.errors.length ? ` ${result.errors.join(' ')}` : ''}`,
        });
      } else {
        setMessage({ type: 'err', text: result.errors.join(' ') || 'Import failed.' });
      }
    };
    reader.readAsText(file);
  };

  const handleDeleteAll = () => {
    if (!confirm(`Delete all ${count} decisions permanently? This cannot be undone.`)) return;
    deleteAllDecisions();
    setMessage({ type: 'ok', text: 'All decisions deleted.' });
  };

  const handleSignOut = () => {
    lockEncryption();
    clearSession();
    navigate('/login');
  };

  const saveProfile = () => {
    saveUserProfile(profile);
    setMessage({ type: 'ok', text: `Plan updated to ${PLAN_LABELS[profile.plan]}.` });
  };

  const saveBusiness = () => {
    saveBusinessProfile(business);
    setMessage({ type: 'ok', text: 'Business profile saved.' });
  };

  return (
    <AppShell title="Settings & Data" backTo="/dashboard" backLabel="Back to dashboard">
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {message && (
          <Alert variant={message.type === 'ok' ? 'info' : 'destructive'}>
            <AlertDescription>{message.text}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Crown className="h-4 w-4" /> Plan & profile
            </CardTitle>
            <CardDescription>
              Demo mode: switch plans locally. Premium unlocks Advisor; Business adds Strategy Hub.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="plan">Plan tier</Label>
              <Select
                value={profile.plan}
                onValueChange={v => setProfile({ ...profile, plan: v as PlanTier })}
              >
                <SelectTrigger id="plan">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(PLAN_LABELS) as PlanTier[]).map(p => (
                    <SelectItem key={p} value={p}>{PLAN_LABELS[p]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Display name (for Advisor)</Label>
              <Input
                id="name"
                value={profile.displayName}
                onChange={e => setProfile({ ...profile, displayName: e.target.value })}
                placeholder="Alex"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="risk">Risk tolerance</Label>
              <Select
                value={profile.riskTolerance}
                onValueChange={v => setProfile({ ...profile, riskTolerance: v as typeof profile.riskTolerance })}
              >
                <SelectTrigger id="risk"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={saveProfile}>Save profile</Button>
            <div className="flex flex-wrap gap-2 pt-2 border-t">
              <Button
                variant="secondary"
                size="sm"
                disabled={checkoutLoading !== null || profile.plan === 'premium'}
                onClick={() => upgrade('premium')}
              >
                <CreditCard className="h-4 w-4" />
                {checkoutLoading === 'premium' ? 'Loading…' : 'Subscribe Premium — $24/mo'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={checkoutLoading !== null || profile.plan === 'business'}
                onClick={() => upgrade('business')}
              >
                <CreditCard className="h-4 w-4" />
                {checkoutLoading === 'business' ? 'Loading…' : 'Subscribe Business — $49/mo'}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Brain className="h-4 w-4" /> Advisor memory
            </CardTitle>
            <CardDescription>Facts the advisor remembers — also add via chat (“remember that I…”).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {memory.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">No memory saved yet.</p>
            ) : (
              memory.map(m => (
                <div key={m.id} className="flex items-start justify-between gap-2 p-2 rounded-lg border text-sm">
                  <span>{m.fact}</span>
                  <Button variant="ghost" size="icon" className="shrink-0 h-7 w-7" onClick={() => { removeMemory(m.id); refreshMemory(); }}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {(profile.plan === 'business') && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Briefcase className="h-4 w-4" /> Business profile
              </CardTitle>
              <CardDescription>Organization context for strategy planning and advisor replies.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="org">Organization</Label>
                <Input
                  id="org"
                  value={business.organizationName}
                  onChange={e => setBusiness({ ...business, organizationName: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="industry">Industry</Label>
                <Input
                  id="industry"
                  value={business.industry}
                  onChange={e => setBusiness({ ...business, industry: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="team">Team size</Label>
                <Input
                  id="team"
                  type="number"
                  value={business.teamSize ?? ''}
                  onChange={e => setBusiness({ ...business, teamSize: e.target.value ? Number(e.target.value) : null })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="themes">Strategic themes (comma-separated)</Label>
                <Textarea
                  id="themes"
                  value={business.strategicThemes.join(', ')}
                  onChange={e =>
                    setBusiness({
                      ...business,
                      strategicThemes: e.target.value.split(',').map(s => s.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Growth, retention, new markets"
                />
              </div>
              <Button onClick={saveBusiness}>Save business profile</Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Cloud className="h-4 w-4" /> Account & cloud sync
            </CardTitle>
            <CardDescription>
              {signedIn
                ? `Signed in as ${accountEmail ?? '…'}. Decisions sync across devices when online.`
                : 'Sign in to sync decisions and outcomes across browsers.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <SyncStatusBadge />
            {hasPendingSync() && (
              <span className="text-xs text-muted-foreground">Changes queued — will sync when back online.</span>
            )}
            {!signedIn && (
              <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
                Sign in
              </Button>
            )}
            {signedIn && (
              <Button variant="outline" size="sm" onClick={() => void fullSync()}>
                Sync now
              </Button>
            )}
          </CardContent>
        </Card>

        {signedIn && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <LockKeyhole className="h-4 w-4" /> Cloud encryption
              </CardTitle>
              <CardDescription>
                Optional AES-GCM encryption before sync — server stores ciphertext only. You must unlock
                on each device with your passphrase.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isEncryptionEnabled() ? (
                <>
                  <p className="text-sm text-muted-foreground">
                    Status: {encryptionUnlocked ? 'Unlocked — syncing encrypted' : 'Locked — enter passphrase to sync'}
                  </p>
                  {!encryptionUnlocked && (
                    <div className="flex flex-wrap gap-2">
                      <Input
                        type="password"
                        placeholder="Passphrase"
                        value={encryptionPass}
                        onChange={e => setEncryptionPass(e.target.value)}
                        className="max-w-xs"
                      />
                      <Button
                        size="sm"
                        onClick={async () => {
                          const ok = await unlockEncryption(encryptionPass);
                          if (ok) {
                            setEncryptionUnlocked(true);
                            setEncryptionPass('');
                            setMessage({ type: 'ok', text: 'Encryption unlocked.' });
                            await fullSync();
                          } else {
                            setMessage({ type: 'err', text: 'Wrong passphrase.' });
                          }
                        }}
                      >
                        Unlock
                      </Button>
                    </div>
                  )}
                  {encryptionUnlocked && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        lockEncryption();
                        setEncryptionUnlocked(false);
                        setMessage({ type: 'ok', text: 'Encryption locked.' });
                      }}
                    >
                      Lock
                    </Button>
                  )}
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      if (!encryptionPass) {
                        setMessage({ type: 'err', text: 'Enter passphrase to disable encryption.' });
                        return;
                      }
                      const ok = await unlockEncryption(encryptionPass);
                      if (!ok) {
                        setMessage({ type: 'err', text: 'Wrong passphrase.' });
                        return;
                      }
                      disableEncryption();
                      setEncryptionUnlocked(false);
                      setEncryptionPass('');
                      setMessage({ type: 'ok', text: 'Encryption disabled — re-sync to store plaintext on server.' });
                      await fullSync();
                    }}
                  >
                    Disable encryption
                  </Button>
                </>
              ) : (
                <>
                  <div className="grid gap-2 max-w-sm">
                    <Input
                      type="password"
                      placeholder="New passphrase (min 8 chars)"
                      value={encryptionPass}
                      onChange={e => setEncryptionPass(e.target.value)}
                    />
                    <Input
                      type="password"
                      placeholder="Confirm passphrase"
                      value={encryptionConfirm}
                      onChange={e => setEncryptionConfirm(e.target.value)}
                    />
                  </div>
                  <Button
                    size="sm"
                    onClick={async () => {
                      if (encryptionPass !== encryptionConfirm) {
                        setMessage({ type: 'err', text: 'Passphrases do not match.' });
                        return;
                      }
                      try {
                        await enableEncryption(encryptionPass);
                        setEncryptionUnlocked(true);
                        setEncryptionPass('');
                        setEncryptionConfirm('');
                        setMessage({ type: 'ok', text: 'Encryption enabled — future syncs are encrypted.' });
                        await fullSync();
                      } catch (err) {
                        setMessage({
                          type: 'err',
                          text: err instanceof Error ? err.message : 'Could not enable encryption.',
                        });
                      }
                    }}
                  >
                    Enable encryption
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Mail className="h-4 w-4" /> Email review reminders
            </CardTitle>
            <CardDescription>
              Get nudged when reviews are overdue or outcome check-ins are due — keeps your accountability loop closed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={emailReminders}
                disabled={!signedIn}
                onChange={e => {
                  const enabled = e.target.checked;
                  setEmailReminders(enabled);
                  void updateEmailReminders(enabled);
                }}
              />
              Send email reminders for overdue reviews and outcome check-ins
            </label>
            {!signedIn && (
              <p className="text-xs text-muted-foreground">Sign in to enable email reminders.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" /> Community outcomes (opt-in)
            </CardTitle>
            <CardDescription>
              Export anonymized outcome stats — no titles or personal notes. Future community insights
              will use opt-in aggregates only.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={communityOptIn}
                onChange={e => {
                  setCommunityOptInState(e.target.checked);
                  setCommunityOptIn(e.target.checked);
                }}
              />
              I opt in to anonymized outcome export
            </label>
            <Button
              variant="outline"
              size="sm"
              disabled={!communityOptIn}
              onClick={() => exportAnonymizedOutcomesJson()}
            >
              Export anonymized JSON
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4" /> Launch readiness
            </CardTitle>
            <CardDescription>
              Security & trust checklist — {trustScore}% of required items complete.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {isAdmin() && (
              <Button variant="outline" size="sm" onClick={() => navigate('/admin')}>
                <ShieldCheck className="h-4 w-4" /> Admin console
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => navigate('/launch-readiness')}>
              View full checklist
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                resetOnboarding();
                navigate('/dashboard');
              }}
            >
              Replay onboarding tour
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-4 w-4" /> Privacy & storage
            </CardTitle>
            <CardDescription>
              {signedIn
                ? `${count} decisions — local-first with encrypted-at-rest server backup (dev: SQLite). Export anytime below.`
                : `Decisions stay in your browser (${count} decisions) until you create an account. Advisor sends context to API when online.`}
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Backup & restore</CardTitle>
            <CardDescription>Export regularly — clearing browser data will erase your decisions.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => exportAllDecisionsJson()}>
              <Download className="h-4 w-4" /> Export all JSON
            </Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" /> Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0];
                if (f) handleImport(f);
                e.target.value = '';
              }}
            />
          </CardContent>
        </Card>

        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-base text-destructive">Danger zone</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button variant="destructive" onClick={handleDeleteAll} disabled={count === 0}>
              <Trash2 className="h-4 w-4" /> Delete all decisions
            </Button>
            <Button variant="outline" onClick={handleSignOut}>
              Sign out
            </Button>
          </CardContent>
        </Card>
      </main>
    </AppShell>
  );
}
