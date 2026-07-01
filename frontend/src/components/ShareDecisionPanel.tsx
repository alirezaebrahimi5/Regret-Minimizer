import type { Decision } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { isAuthenticated } from '@/lib/auth';
import { createServerShare, publicShareUrl } from '@/lib/share-api';
import { buildShareUrl, createShareLink, shareDecisionWithTeam } from '@/lib/team-storage';
import { Copy, Link2, Loader2, Users } from 'lucide-react';
import { useState } from 'react';

interface Props {
  decision: Decision;
}

export function ShareDecisionPanel({ decision }: Props) {
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createLink = async () => {
    setLoading(true);
    setError(null);
    shareDecisionWithTeam(decision.id);

    if (isAuthenticated()) {
      const server = await createServerShare(decision);
      if (server) {
        setShareUrl(server.share_url || publicShareUrl(server.token));
        setLoading(false);
        return;
      }
      setError('Could not create server link — using local fallback.');
    }

    const snapshot = createShareLink(decision);
    setShareUrl(buildShareUrl(snapshot.token));
    setLoading(false);
  };

  const copy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl border bg-card p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Users className="h-4 w-4 text-primary" /> Share with coach or partner
      </div>
      <p className="text-xs text-muted-foreground">
        Generate a read-only link anyone can open — works across devices. Expires in 30 days.
      </p>
      {shareUrl ? (
        <div className="flex gap-2">
          <Input readOnly value={shareUrl} className="text-xs" />
          <Button variant="outline" size="icon" onClick={copy} aria-label="Copy link">
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <Button variant="outline" size="sm" onClick={() => void createLink()} disabled={loading} className="gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
          Create share link
        </Button>
      )}
      {copied && <p className="text-xs text-primary">Link copied!</p>}
      {error && <p className="text-xs text-muted-foreground">{error}</p>}
    </div>
  );
}
