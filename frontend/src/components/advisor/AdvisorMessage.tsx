import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Bot, ExternalLink, Sparkles } from 'lucide-react';
import type { AdvisorAction, ChatMessage } from '@/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface Props {
  message: ChatMessage;
  onRunAction?: (action: AdvisorAction) => void;
}

export function AdvisorMessageBubble({ message, onRunAction }: Props) {
  const isUser = message.role === 'user';

  return (
    <div className={cn('flex gap-3', isUser ? 'justify-end' : 'justify-start')}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-1">
          <Bot className="h-4 w-4 text-primary" />
        </div>
      )}
      <div className={cn('max-w-[85%] space-y-2', isUser && 'text-right')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-3 text-sm leading-relaxed',
            isUser ? 'bg-primary text-primary-foreground ml-auto' : 'bg-muted border',
          )}
        >
          <MarkdownLite text={message.content} />
        </div>
        {!isUser && message.source && (
          <Badge variant="outline" className="text-[10px]">
            {message.source === 'llm' ? 'AI' : message.source === 'mock' ? 'Dev mock' : 'Advisor'}
          </Badge>
        )}
        {!isUser && message.actions && message.actions.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {message.actions.map((action, i) => (
              <Button
                key={i}
                size="sm"
                variant="secondary"
                className="gap-1.5"
                onClick={() => onRunAction?.(action)}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MarkdownLite({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        return part.split('\n').map((line, j, arr) => (
          <span key={`${i}-${j}`}>
            {line}
            {j < arr.length - 1 && <br />}
          </span>
        ));
      })}
    </span>
  );
}

interface HistorySidebarProps {
  decisions: { id: string; title: string; status: string; regretScore: number | null }[];
  memory: { id: string; fact: string }[];
}

export function AdvisorContextSidebar({ decisions, memory }: HistorySidebarProps) {
  return (
    <div className="space-y-4">
      <CardSection title="Your memory" empty="Say “remember that I…” in chat">
        {memory.slice(0, 6).map(m => (
          <p key={m.id} className="text-xs text-muted-foreground border-l-2 border-primary/30 pl-2 py-1">
            {m.fact}
          </p>
        ))}
      </CardSection>
      <CardSection title="Decision history" empty="No decisions yet">
        {decisions.slice(0, 8).map(d => (
          <Link
            key={d.id}
            to={`/workspace/${d.id}`}
            className="flex items-center justify-between gap-2 text-xs p-2 rounded-md hover:bg-muted transition-colors group"
          >
            <span className="truncate group-hover:text-primary">{d.title}</span>
            <ExternalLink className="h-3 w-3 shrink-0 opacity-0 group-hover:opacity-100" />
          </Link>
        ))}
      </CardSection>
    </div>
  );
}

function CardSection({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: ReactNode;
}) {
  const hasContent = Array.isArray(children)
    ? (children as ReactNode[]).length > 0
    : !!children;
  return (
    <div className="rounded-xl border bg-card p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{title}</h3>
      {hasContent ? <div className="space-y-1">{children}</div> : (
        <p className="text-xs text-muted-foreground italic">{empty}</p>
      )}
    </div>
  );
}
