import type { AdvisorAction, ChatMessage } from '@/types';
import { getBusinessProfile, getUserProfile, memoryFacts } from '@/lib/profile';
import { listDecisions } from '@/lib/storage';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export interface AdvisorApiResponse {
  reply: string;
  actions: AdvisorAction[];
  suggested_followups: string[];
  source: 'llm' | 'local' | 'mock';
}

export interface StreamDonePayload {
  actions: AdvisorAction[];
  suggested_followups: string[];
  source: 'llm' | 'local' | 'mock';
}

function buildPayload(message: string, history: ChatMessage[]) {
  const profile = getUserProfile();
  const business = getBusinessProfile();
  const decisions = listDecisions();
  return {
    message,
    history: history.slice(-20).map(m => ({ role: m.role, content: m.content })),
    user_memory: memoryFacts(),
    plan: profile.plan,
    display_name: profile.displayName,
    risk_tolerance: profile.riskTolerance,
    business_profile: business.organizationName
      ? {
          organization_name: business.organizationName,
          industry: business.industry,
          team_size: business.teamSize,
          strategic_themes: business.strategicThemes,
        }
      : null,
    decision_summaries: decisions.map(d => ({
      id: d.id,
      title: d.title,
      category: d.category,
      status: d.status,
      regret_score: d.regretScore,
      progress: d.progress,
    })),
  };
}

export async function sendAdvisorChat(
  message: string,
  history: ChatMessage[],
): Promise<AdvisorApiResponse> {
  const profile = getUserProfile();
  const payload = buildPayload(message, history);

  try {
    const response = await fetch(`${API_URL}/api/v1/advisor/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`Advisor API ${response.status}`);
    return response.json();
  } catch {
    return localAdvisorFallback(message, profile.plan);
  }
}

export async function streamAdvisorChat(
  message: string,
  history: ChatMessage[],
  onToken: (chunk: string) => void,
): Promise<StreamDonePayload> {
  const profile = getUserProfile();
  const payload = buildPayload(message, history);

  try {
    const response = await fetch(`${API_URL}/api/v1/advisor/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok || !response.body) throw new Error('Stream unavailable');

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = JSON.parse(line.slice(6)) as {
          type: string;
          content?: string;
          actions?: AdvisorAction[];
          suggested_followups?: string[];
          source?: 'llm' | 'local' | 'mock';
        };
        if (data.type === 'token' && data.content) onToken(data.content);
        if (data.type === 'done') {
          return {
            actions: data.actions ?? [],
            suggested_followups: data.suggested_followups ?? [],
            source: data.source ?? 'local',
          };
        }
      }
    }
    throw new Error('Stream ended without done event');
  } catch {
    const fallback = localAdvisorFallback(message, profile.plan);
    for (const chunk of fallback.reply.match(/.{1,18}/g) ?? [fallback.reply]) {
      onToken(chunk);
    }
    return {
      actions: fallback.actions,
      suggested_followups: fallback.suggested_followups,
      source: fallback.source,
    };
  }
}

function localAdvisorFallback(message: string, plan: string): AdvisorApiResponse {
  if (plan === 'free') {
    return {
      reply: 'Upgrade to **Premium** to unlock your AI decision advisor.',
      actions: [],
      suggested_followups: ['Tell me about Premium'],
      source: 'local',
    };
  }

  const lower = message.toLowerCase();
  if (lower.includes('remember')) {
    const fact = message.replace(/remember\s*(that\s*)?/i, '').trim();
    return {
      reply: `I'll remember: **${fact}**`,
      actions: [{ type: 'add_memory', label: 'Save to memory', payload: { fact } }],
      suggested_followups: ['What should I decide next?'],
      source: 'local',
    };
  }

  const decisionPayload = {
    title: message.slice(0, 80),
    context: message,
    category: 'Other',
    criteria: [
      { name: 'Impact', weight: 5 },
      { name: 'Risk', weight: 4 },
      { name: 'Alignment', weight: 4 },
    ],
    scenarios: [
      { name: 'Path A', scores: [7, 4, 6] },
      { name: 'Path B', scores: [5, 7, 8] },
    ],
  };

  if (plan === 'business') {
    return {
      reply:
        "I've structured your decision and a linked initiative (offline mode). " +
        'Tap **Create decision + initiative** to open both.',
      actions: [
        {
          type: 'create_decision_with_initiative',
          label: 'Create decision + initiative',
          payload: {
            ...decisionPayload,
            initiative: {
              title: decisionPayload.title,
              description: message,
              impact: 8,
              effort: 5,
              priority: 'next',
            },
          },
        },
      ],
      suggested_followups: ['Show my decision history'],
      source: 'local',
    };
  }

  return {
    reply:
      "I'm your decision advisor (offline mode). Describe the choice you're facing — " +
      "I'll structure criteria and scenarios you can refine in a new workspace.",
    actions: [
      { type: 'create_decision', label: 'Create decision workspace', payload: decisionPayload },
    ],
    suggested_followups: ['Show my decision history', 'Add another scenario'],
    source: 'local',
  };
}
