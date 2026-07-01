import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LockKeyhole } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isEncryptionEnabled, isEncryptionUnlocked, unlockEncryption } from '@/lib/encryption';

export function EncryptionUnlockBanner() {
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(isEncryptionUnlocked());

  if (!isEncryptionEnabled() || unlocked) return null;

  const handleUnlock = async () => {
    setError(null);
    const ok = await unlockEncryption(passphrase);
    if (ok) {
      setUnlocked(true);
      setPassphrase('');
    } else {
      setError('Wrong passphrase — cloud data stays locked until you unlock.');
    }
  };

  return (
    <Alert className="mb-6 border-primary/30">
      <LockKeyhole className="h-4 w-4" />
      <AlertTitle>Encryption locked</AlertTitle>
      <AlertDescription className="space-y-3 mt-2">
        <p className="text-sm">
          Your cloud backups are encrypted. Enter your passphrase to sync and decrypt on this device.
        </p>
        <div className="flex flex-wrap gap-2">
          <Input
            type="password"
            placeholder="Encryption passphrase"
            value={passphrase}
            onChange={e => setPassphrase(e.target.value)}
            className="max-w-xs"
          />
          <Button size="sm" onClick={() => void handleUnlock()}>
            Unlock
          </Button>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/settings">Settings</Link>
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </AlertDescription>
    </Alert>
  );
}
