import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Trash2, UserPlus, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  addTeamMember,
  buildShareUrl,
  getTeamWorkspace,
  listShareLinks,
  removeTeamMember,
  revokeShareLink,
  unshareDecision,
  updateTeamName,
} from '@/lib/team-storage';
import { getDecision } from '@/lib/storage';
import {
  listServerShares,
  revokeServerShare,
  type ServerShareSummary,
} from '@/lib/share-api';
import { isAuthenticated } from '@/lib/auth';
import { isPremiumOrAbove } from '@/lib/profile';
import type { TeamMember } from '@/types';

export function Team() {
  const premium = isPremiumOrAbove();
  const [team, setTeam] = useState(getTeamWorkspace);
  const [shares, setShares] = useState(listShareLinks);
  const [serverShares, setServerShares] = useState<ServerShareSummary[]>([]);
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<TeamMember['role']>('viewer');

  const sharedDecisions = useMemo(
    () =>
      team.sharedDecisionIds
        .map(id => ({ id, decision: getDecision(id) }))
        .filter(x => x.decision),
    [team.sharedDecisionIds],
  );

  const refresh = () => {
    setTeam(getTeamWorkspace());
    setShares(listShareLinks());
    if (isAuthenticated()) {
      void listServerShares().then(setServerShares);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  if (!premium) {
    return (
      <AppShell title="Team" backTo="/dashboard">
        <main className="max-w-lg mx-auto px-4 py-16 text-center text-muted-foreground">
          Upgrade to Premium to collaborate with teammates and share read-only decision views.
        </main>
      </AppShell>
    );
  }

  return (
    <AppShell title="Team Workspace" backTo="/dashboard">
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <Users className="h-4 w-4" /> {team.name}
            </CardTitle>
            <CardDescription>Share read-only links with coaches and partners — links work on any device.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="team-name">Workspace name</Label>
              <div className="flex gap-2">
                <Input
                  id="team-name"
                  value={team.name}
                  onChange={e => setTeam({ ...team, name: e.target.value })}
                />
                <Button onClick={() => { updateTeamName(team.name); refresh(); }}>Save</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Members</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {team.members.map(m => (
              <div key={m.id} className="flex items-center justify-between p-3 rounded-lg border text-sm">
                <div>
                  <p className="font-medium">{m.name}</p>
                  <p className="text-xs text-muted-foreground">{m.email || 'No email'} · {m.role}</p>
                </div>
                {m.role !== 'owner' && (
                  <Button variant="ghost" size="icon" onClick={() => { removeTeamMember(m.id); refresh(); }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            <div className="grid sm:grid-cols-3 gap-2 pt-2 border-t">
              <Input placeholder="Name" value={memberName} onChange={e => setMemberName(e.target.value)} />
              <Input placeholder="Email" value={memberEmail} onChange={e => setMemberEmail(e.target.value)} />
              <Select value={memberRole} onValueChange={v => setMemberRole(v as TeamMember['role'])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="viewer">Viewer</SelectItem>
                  <SelectItem value="editor">Editor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              disabled={!memberName.trim()}
              onClick={() => {
                addTeamMember({ name: memberName, email: memberEmail, role: memberRole });
                setMemberName('');
                setMemberEmail('');
                refresh();
              }}
            >
              <UserPlus className="h-4 w-4" /> Add member
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Shared decisions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {sharedDecisions.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">Share a decision from its workspace.</p>
            ) : (
              sharedDecisions.map(({ id, decision }) => (
                <div key={id} className="flex items-center justify-between p-3 rounded-lg border">
                  <Link to={`/workspace/${id}`} className="font-medium text-sm hover:text-primary">
                    {decision!.title}
                  </Link>
                  <Button variant="ghost" size="sm" onClick={() => { unshareDecision(id); refresh(); }}>
                    Remove
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Active share links (cloud)</CardTitle>
            <CardDescription>Cross-device links stored on the server.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {serverShares.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">Create a link from any decision workspace.</p>
            ) : (
              serverShares.map(s => (
                <div key={s.token} className="flex items-center justify-between gap-2 p-3 rounded-lg border text-xs">
                  <div>
                    <p className="font-medium">{s.title}</p>
                    <p className="text-muted-foreground truncate max-w-[240px]">{s.share_url}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="outline" size="icon" asChild>
                      <a href={s.share_url} target="_blank" rel="noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        void revokeServerShare(s.token).then(() => refresh());
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Local share links (legacy)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {shares.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">No local links.</p>
            ) : (
              shares.map(s => (
                <div key={s.token} className="flex items-center justify-between gap-2 p-3 rounded-lg border text-xs">
                  <div>
                    <p className="font-medium">{s.title}</p>
                    <p className="text-muted-foreground truncate max-w-[240px]">{buildShareUrl(s.token)}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="outline" size="icon" asChild>
                      <a href={buildShareUrl(s.token)} target="_blank" rel="noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => { revokeShareLink(s.token); refresh(); }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </main>
    </AppShell>
  );
}
