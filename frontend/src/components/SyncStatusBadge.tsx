import { useEffect, useState } from 'react';
import { Cloud, CloudOff, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { isAuthenticated } from '@/lib/auth';
import { onSyncStatus, type SyncStatus } from '@/lib/sync';

const LABELS: Record<SyncStatus, string> = {
  idle: 'Local only',
  syncing: 'Syncing…',
  synced: 'Cloud synced',
  error: 'Sync error',
  offline: 'Not signed in',
  queued: 'Sync pending',
};

export function SyncStatusBadge() {
  const [status, setStatus] = useState<SyncStatus>(isAuthenticated() ? 'idle' : 'offline');

  useEffect(() => onSyncStatus(setStatus), []);

  if (!isAuthenticated() && status === 'offline') {
    return (
      <Badge variant="outline" className="gap-1 font-normal text-xs">
        <CloudOff className="h-3 w-3" /> Local only
      </Badge>
    );
  }

  return (
    <Badge
      variant={status === 'synced' ? 'success' : status === 'error' ? 'destructive' : 'secondary'}
      className="gap-1 font-normal text-xs"
    >
      {status === 'syncing' ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <Cloud className="h-3 w-3" />
      )}
      {LABELS[status]}
    </Badge>
  );
}
