import { v4 as uuidv4 } from 'uuid';
import type { AdvisorAction, ChatMessage, Decision, DecisionCategory } from '@/types';
import { createInitiative, linkInitiativeToDecision, listInitiatives } from '@/lib/business-storage';
import { addMemory } from '@/lib/profile';
import { streamAdvisorChat } from '@/lib/advisor-api';
import { saveDecision } from '@/lib/storage';

export interface ActionResult {
  type: AdvisorAction['type'];
  label: string;
  decisionId?: string;
  initiativeId?: string;
  memoryId?: string;
}

export function createDecisionFromPayload(payload: Record<string, unknown>): Decision {
  const criteriaRaw = (payload.criteria as { name: string; weight: number }[]) ?? [];
  const scenariosRaw = (payload.scenarios as { name: string; scores: number[] }[]) ?? [];

  const criteria = criteriaRaw.map(c => ({
    id: uuidv4(),
    name: c.name,
    weight: c.weight,
  }));

  const scenarios = scenariosRaw.map(s => {
    const scores: Record<string, number> = {};
    criteria.forEach((c, i) => {
      scores[c.id] = s.scores?.[i] ?? 5;
    });
    return {
      id: uuidv4(),
      name: s.name,
      scores,
    };
  });

  const now = new Date().toISOString();
  const decision: Decision = {
    id: uuidv4(),
    title: String(payload.title ?? 'Untitled Decision'),
    context: String(payload.context ?? ''),
    category: (payload.category as DecisionCategory) ?? 'Other',
    status: 'draft',
    criteria,
    scenarios,
    journalEntry: '',
    moodEntries: [],
    outcomeCheckIns: [],
    createdAt: now,
    updatedAt: now,
  };

  return saveDecision(decision);
}

export function executeAdvisorAction(action: AdvisorAction): ActionResult {
  switch (action.type) {
    case 'create_decision': {
      const decision = createDecisionFromPayload(action.payload);
      return { type: action.type, label: action.label, decisionId: decision.id };
    }
    case 'add_memory': {
      const fact = String(action.payload.fact ?? '');
      const entry = addMemory(fact, action.payload.category as string | undefined);
      return { type: action.type, label: action.label, memoryId: entry.id };
    }
    case 'create_initiative': {
      const initiative = createInitiative({
        title: String(action.payload.title ?? 'New initiative'),
        description: String(action.payload.description ?? ''),
        impact: Number(action.payload.impact ?? 5),
        effort: Number(action.payload.effort ?? 5),
        priority: action.payload.priority as 'now' | 'next' | 'later' | undefined,
      });
      return { type: action.type, label: action.label, initiativeId: initiative.id };
    }
    case 'create_decision_with_initiative': {
      const { initiative: initRaw, ...decisionPayload } = action.payload;
      const decision = createDecisionFromPayload(decisionPayload);
      const init = initRaw as Record<string, unknown> | undefined;
      const initiative = createInitiative({
        title: String(init?.title ?? decision.title),
        description: String(init?.description ?? decision.context),
        impact: Number(init?.impact ?? 8),
        effort: Number(init?.effort ?? 5),
        priority: (init?.priority as 'now' | 'next' | 'later') ?? 'next',
      });
      linkInitiativeToDecision(initiative.id, decision.id);
      return {
        type: action.type,
        label: action.label,
        decisionId: decision.id,
        initiativeId: initiative.id,
      };
    }
    case 'link_decision': {
      const decisionId = String(action.payload.decision_id ?? '');
      const initiativeTitle = action.payload.initiative_title as string | undefined;
      if (decisionId && initiativeTitle) {
        const match = listInitiatives().find(i => i.title === initiativeTitle);
        if (match) linkInitiativeToDecision(match.id, decisionId);
      }
      return { type: action.type, label: action.label, decisionId };
    }
    default:
      return { type: action.type, label: action.label };
  }
}

export async function chatWithAdvisor(
  message: string,
  history: ChatMessage[],
  onStream?: (partial: string) => void,
): Promise<{ reply: ChatMessage; followups: string[] }> {
  let content = '';
  const done = await streamAdvisorChat(message, history, chunk => {
    content += chunk;
    onStream?.(content);
  });
  const reply: ChatMessage = {
    id: crypto.randomUUID(),
    role: 'assistant',
    content,
    createdAt: new Date().toISOString(),
    actions: done.actions,
    source: done.source,
  };
  return { reply, followups: done.suggested_followups };
}
