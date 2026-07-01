import type { Decision } from '@/types';
import type { ShareSnapshot, TeamMember, TeamWorkspace } from '@/types';

const TEAM_KEY = 'regret-minimizer:team';
const SHARE_KEY = 'regret-minimizer:shares';

function defaultTeam(): TeamWorkspace {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name: 'My Team',
    members: [
      {
        id: crypto.randomUUID(),
        name: 'You',
        email: '',
        role: 'owner',
      },
    ],
    sharedDecisionIds: [],
    createdAt: now,
  };
}

export function getTeamWorkspace(): TeamWorkspace {
  try {
    const raw = localStorage.getItem(TEAM_KEY);
    return raw ? (JSON.parse(raw) as TeamWorkspace) : defaultTeam();
  } catch {
    return defaultTeam();
  }
}

export function saveTeamWorkspace(team: TeamWorkspace): void {
  localStorage.setItem(TEAM_KEY, JSON.stringify(team));
}

export function updateTeamName(name: string): TeamWorkspace {
  const team = { ...getTeamWorkspace(), name };
  saveTeamWorkspace(team);
  return team;
}

export function addTeamMember(member: Omit<TeamMember, 'id'>): TeamWorkspace {
  const team = getTeamWorkspace();
  team.members.push({ ...member, id: crypto.randomUUID() });
  saveTeamWorkspace(team);
  return team;
}

export function removeTeamMember(id: string): TeamWorkspace {
  const team = getTeamWorkspace();
  team.members = team.members.filter(m => m.id !== id && m.role !== 'owner');
  saveTeamWorkspace(team);
  return team;
}

export function shareDecisionWithTeam(decisionId: string): TeamWorkspace {
  const team = getTeamWorkspace();
  if (!team.sharedDecisionIds.includes(decisionId)) {
    team.sharedDecisionIds.unshift(decisionId);
  }
  saveTeamWorkspace(team);
  return team;
}

export function unshareDecision(decisionId: string): TeamWorkspace {
  const team = getTeamWorkspace();
  team.sharedDecisionIds = team.sharedDecisionIds.filter(id => id !== decisionId);
  saveTeamWorkspace(team);
  return team;
}

function readShares(): ShareSnapshot[] {
  try {
    const raw = localStorage.getItem(SHARE_KEY);
    return raw ? (JSON.parse(raw) as ShareSnapshot[]) : [];
  } catch {
    return [];
  }
}

function writeShares(shares: ShareSnapshot[]) {
  localStorage.setItem(SHARE_KEY, JSON.stringify(shares.slice(0, 50)));
}

export function createShareLink(decision: Decision, expiresDays = 30): ShareSnapshot {
  const token = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
  const snapshot: ShareSnapshot = {
    token,
    decisionId: decision.id,
    title: decision.title,
    payload: btoa(unescape(encodeURIComponent(JSON.stringify(decision)))),
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + expiresDays * 86400000).toISOString(),
  };
  writeShares([snapshot, ...readShares()]);
  return snapshot;
}

export function getShareByToken(token: string): ShareSnapshot | null {
  return readShares().find(s => s.token === token) ?? null;
}

export function decodeShareDecision(snapshot: ShareSnapshot): Decision | null {
  try {
    return JSON.parse(decodeURIComponent(escape(atob(snapshot.payload)))) as Decision;
  } catch {
    return null;
  }
}

export function listShareLinks(): ShareSnapshot[] {
  return readShares();
}

export function revokeShareLink(token: string): void {
  writeShares(readShares().filter(s => s.token !== token));
}

export function buildShareUrl(token: string): string {
  return `${window.location.origin}/share/${token}`;
}
