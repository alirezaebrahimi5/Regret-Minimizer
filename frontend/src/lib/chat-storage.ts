import type { ChatMessage } from '@/types';

const CHAT_KEY = 'regret-minimizer:chat';

export function loadChatHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: ChatMessage[]): void {
  localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-100)));
}

export function appendChatMessage(message: ChatMessage): ChatMessage[] {
  const next = [...loadChatHistory(), message];
  saveChatHistory(next);
  return next;
}

export function clearChatHistory(): void {
  localStorage.removeItem(CHAT_KEY);
}

export function createChatMessage(
  role: ChatMessage['role'],
  content: string,
  extra?: Partial<ChatMessage>,
): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content,
    createdAt: new Date().toISOString(),
    ...extra,
  };
}
