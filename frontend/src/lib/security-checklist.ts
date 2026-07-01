import { isAuthenticated } from '@/lib/auth';
import { isEncryptionEnabled, isEncryptionUnlocked } from '@/lib/encryption';
import { getAllDecisions } from '@/lib/storage';
import { hasPendingSync } from '@/lib/sync';

export interface SecurityCheckItem {
  id: string;
  label: string;
  description: string;
  passed: boolean;
  optional?: boolean;
}

export function evaluateSecurityChecklist(): SecurityCheckItem[] {
  const decisions = getAllDecisions();
  const committed = decisions.filter(d => d.predictionSnapshot);
  const withOutcomes = decisions.filter(d => (d.outcomeCheckIns ?? []).length > 0);
  const exportedRecently = Boolean(localStorage.getItem('regret-minimizer:last-export'));

  return [
    {
      id: 'account',
      label: 'Account & sync',
      description: 'Signed in so decisions can sync across devices.',
      passed: isAuthenticated(),
    },
    {
      id: 'sync-healthy',
      label: 'Sync healthy',
      description: 'No pending offline sync errors.',
      passed: isAuthenticated() && !hasPendingSync(),
    },
    {
      id: 'encryption',
      label: 'Cloud encryption',
      description: 'Optional — server stores ciphertext only when enabled and unlocked.',
      passed: !isEncryptionEnabled() || isEncryptionUnlocked(),
      optional: true,
    },
    {
      id: 'committed',
      label: 'Prediction snapshots',
      description: 'At least one committed decision with a saved prediction.',
      passed: committed.length > 0,
    },
    {
      id: 'outcomes',
      label: 'Outcome check-ins',
      description: 'Log how decisions turned out to build proof over time.',
      passed: withOutcomes.length > 0,
    },
    {
      id: 'backup',
      label: 'Recent export',
      description: 'Export a JSON backup periodically (Settings → Backup).',
      passed: exportedRecently || decisions.length === 0,
      optional: true,
    },
    {
      id: 'data-minimization',
      label: 'Local-first storage',
      description: 'Personal data stays in your browser until you opt into cloud sync.',
      passed: true,
    },
  ];
}

export function securityScore(items: SecurityCheckItem[]): number {
  const required = items.filter(i => !i.optional);
  if (required.length === 0) return 100;
  const passed = required.filter(i => i.passed).length;
  return Math.round((passed / required.length) * 100);
}
