import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Crown, Send, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { AdvisorContextSidebar, AdvisorMessageBubble } from '@/components/advisor/AdvisorMessage';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { chatWithAdvisor, executeAdvisorAction } from '@/lib/advisor-actions';
import {
  appendChatMessage,
  clearChatHistory,
  createChatMessage,
  loadChatHistory,
} from '@/lib/chat-storage';
import { isPremiumOrAbove, listMemory } from '@/lib/profile';
import { listDecisions } from '@/lib/storage';
import type { AdvisorAction, ChatMessage } from '@/types';

export function Advisor() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChatHistory());
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [followups, setFollowups] = useState<string[]>([]);
  const [streamingText, setStreamingText] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const premium = isPremiumOrAbove();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, streamingText]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg = createChatMessage('user', trimmed);
    const nextHistory = appendChatMessage(userMsg);
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setStreamingText('');

    try {
      const { reply, followups: nextFollowups } = await chatWithAdvisor(trimmed, nextHistory, partial => {
        setStreamingText(partial);
      });
      setStreamingText(null);
      const withReply = appendChatMessage(reply);
      setMessages(withReply);
      setFollowups(nextFollowups);
    } catch {
      setStreamingText(null);
      const err = createChatMessage('assistant', 'Something went wrong. Please try again.');
      setMessages(appendChatMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const runAction = (action: AdvisorAction) => {
    const result = executeAdvisorAction(action);
    if (result.decisionId && result.initiativeId) {
      setToast('Decision + initiative created and linked');
      setTimeout(() => navigate(`/workspace/${result.decisionId}`), 800);
    } else if (result.decisionId) {
      setToast(`Decision created — opening workspace…`);
      setTimeout(() => navigate(`/workspace/${result.decisionId}`), 600);
    } else if (result.initiativeId) {
      setToast('Initiative added to Strategy Hub');
      setTimeout(() => navigate('/strategy'), 800);
    } else if (result.memoryId) {
      setToast('Saved to your memory');
    }
    setTimeout(() => setToast(null), 3000);
  };

  const decisions = listDecisions();
  const memory = listMemory();

  if (!premium) {
    return (
      <AppShell title="Decision Advisor" backTo="/dashboard">
        <main className="max-w-lg mx-auto px-4 py-16 text-center">
          <Crown className="h-12 w-12 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-serif font-semibold mb-2">Premium feature</h2>
          <p className="text-muted-foreground mb-6">
            Chat with your AI decision coach — auto-create workspaces, persistent memory, and personalized guidance.
          </p>
          <Button onClick={() => navigate('/settings')}>Upgrade in Settings</Button>
        </main>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Decision Advisor"
      subtitle="Premium"
      backTo="/dashboard"
      actions={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (confirm('Clear chat history?')) {
              clearChatHistory();
              setMessages([]);
              setFollowups([]);
            }
          }}
        >
          <Trash2 className="h-4 w-4" /> Clear chat
        </Button>
      }
    >
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col min-h-[calc(100vh-4rem)]">
        {toast && (
          <div className="mb-4 p-3 rounded-lg bg-primary/10 text-primary text-sm text-center">{toast}</div>
        )}

        <div className="grid lg:grid-cols-[280px_1fr] gap-6 flex-1 min-h-0">
          <aside className="hidden lg:block">
            <AdvisorContextSidebar
              decisions={decisions.map(d => ({
                id: d.id,
                title: d.title,
                status: d.status,
                regretScore: d.regretScore,
              }))}
              memory={memory}
            />
          </aside>

          <Card className="flex flex-col min-h-[560px] lg:min-h-0">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle className="text-base font-serif">Your decision coach</CardTitle>
                  <CardDescription>
                    Describe a crossroads, review history, or say “remember that I…” — I'll structure decisions for you.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="flex-1 flex flex-col min-h-0 pt-4">
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 min-h-[320px]">
                {messages.length === 0 && (
                  <div className="text-center py-12 text-muted-foreground text-sm">
                    <p className="mb-4">Try: “Should I leave my job for a startup?”</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {[
                        'Show my decision history',
                        'Remember that I value balance over money',
                        'Help prioritize our Q3 roadmap',
                      ].map(q => (
                        <Button key={q} variant="outline" size="sm" onClick={() => send(q)}>
                          {q}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map(m => (
                  <div key={m.id}>
                    <AdvisorMessageBubble message={m} onRunAction={runAction} />
                  </div>
                ))}
                {loading && streamingText !== null && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Bot className="h-4 w-4 text-primary" />
                    </div>
                    <div className="rounded-2xl px-4 py-3 text-sm bg-muted border max-w-[85%]">
                      {streamingText}
                      <span className="inline-block w-2 h-4 bg-primary/60 animate-pulse ml-0.5 align-middle" />
                    </div>
                  </div>
                )}
                {loading && streamingText === null && (
                  <div className="flex gap-2 items-center text-sm text-muted-foreground">
                    <Bot className="h-4 w-4 animate-pulse" /> Thinking…
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {followups.length > 0 && (
                <div className="flex flex-wrap gap-2 py-3 border-t">
                  {followups.map(f => (
                    <Badge
                      key={f}
                      variant="secondary"
                      className="cursor-pointer hover:bg-primary/20"
                      onClick={() => send(f)}
                    >
                      {f}
                    </Badge>
                  ))}
                </div>
              )}

              <form
                className="flex gap-2 pt-3 border-t mt-auto"
                onSubmit={e => {
                  e.preventDefault();
                  send(input);
                }}
              >
                <Textarea
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Describe your decision, ask for strategy help, or save a preference…"
                  className="min-h-[52px] max-h-32 resize-none"
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                />
                <Button type="submit" size="icon" className="shrink-0 h-[52px] w-[52px]" disabled={loading || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </AppShell>
  );
}
