import { useEffect, useState } from 'react';
import { GitMerge } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  getSyncConflicts,
  onSyncConflicts,
  resolveSyncConflict,
  type SyncConflict,
} from '@/lib/sync';

export function SyncConflictPanel() {
  const [conflicts, setConflicts] = useState<SyncConflict[]>(() => getSyncConflicts());

  useEffect(() => onSyncConflicts(setConflicts), []);

  if (conflicts.length === 0) return null;

  return (
    <Alert variant="destructive">
      <GitMerge className="h-4 w-4" />
      <AlertTitle>Sync conflict{conflicts.length > 1 ? 's' : ''}</AlertTitle>
      <AlertDescription className="space-y-3 mt-2">
        <p className="text-sm">
          The same decision was edited on another device. Choose which version to keep.
        </p>
        {conflicts.map(c => (
          <div key={c.decisionId} className="flex flex-wrap items-center gap-2 p-2 rounded border bg-background/80">
            <span className="text-sm font-medium flex-1 min-w-[120px]">{c.title}</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void resolveSyncConflict(c.decisionId, 'local');
              }}
            >
              Keep this device
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                void resolveSyncConflict(c.decisionId, 'remote');
              }}
            >
              Use cloud copy
            </Button>
          </div>
        ))}
      </AlertDescription>
    </Alert>
  );
}
