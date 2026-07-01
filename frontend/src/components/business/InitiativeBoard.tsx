import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import type { InitiativePriority, StrategicInitiative } from '@/types';
import { PRIORITY_LABELS } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { portfolioScore } from '@/lib/business-storage';

interface Props {
  initiatives: StrategicInitiative[];
  selected?: StrategicInitiative | null;
  onSelect: (id: string | null) => void;
  onUpdate: (id: string, patch: Partial<StrategicInitiative>) => void;
  onDelete: (id: string) => void;
  onCreate: (input: {
    title: string;
    description: string;
    impact: number;
    effort: number;
    priority: InitiativePriority;
  }) => void;
}

export function InitiativeBoard({
  initiatives,
  selected,
  onSelect,
  onUpdate,
  onDelete,
  onCreate,
}: Props) {
  const sorted = [...initiatives].sort((a, b) => portfolioScore(b) - portfolioScore(a));

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif">Initiative portfolio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 max-h-[420px] overflow-y-auto">
          {sorted.map(i => (
            <button
              key={i.id}
              type="button"
              onClick={() => onSelect(i.id)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                selected?.id === i.id ? 'border-primary bg-accent' : 'hover:border-primary/40'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-sm">{i.title}</p>
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{i.description}</p>
                </div>
                <Badge variant="outline">{PRIORITY_LABELS[i.priority]}</Badge>
              </div>
              <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                <span>Impact {i.impact}</span>
                <span>Effort {i.effort}</span>
                <span>Score {portfolioScore(i)}</span>
              </div>
              {i.linkedDecisionId && (
                <Link
                  to={`/workspace/${i.linkedDecisionId}`}
                  className="text-xs text-primary mt-2 inline-block hover:underline"
                  onClick={e => e.stopPropagation()}
                >
                  Open linked decision →
                </Link>
              )}
            </button>
          ))}
          {sorted.length === 0 && (
            <p className="text-sm text-muted-foreground italic py-8 text-center">
              No initiatives yet — add one or ask the Advisor.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif">
            {selected ? 'Edit initiative' : 'New initiative'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <InitiativeForm
            initial={selected}
            onSave={data => {
              if (selected) {
                onUpdate(selected.id, data);
              } else {
                onCreate(data);
              }
            }}
            onDelete={selected ? () => onDelete(selected.id) : undefined}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function InitiativeForm({
  initial,
  onSave,
  onDelete,
}: {
  initial?: StrategicInitiative | null;
  onSave: (data: {
    title: string;
    description: string;
    impact: number;
    effort: number;
    priority: InitiativePriority;
  }) => void;
  onDelete?: () => void;
}) {
  const [priority, setPriority] = useState<InitiativePriority>(initial?.priority ?? 'next');

  useEffect(() => {
    setPriority(initial?.priority ?? 'next');
  }, [initial?.id, initial?.priority]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    onSave({
      title: String(fd.get('title') ?? ''),
      description: String(fd.get('description') ?? ''),
      impact: Number(fd.get('impact') ?? 5),
      effort: Number(fd.get('effort') ?? 5),
      priority,
    });
    if (!initial) e.currentTarget.reset();
    setPriority('next');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" defaultValue={initial?.title} required placeholder="Expand EU market" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={initial?.description}
          placeholder="Strategic rationale, constraints, success metrics…"
          className="min-h-[80px]"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="impact">Impact (1–10)</Label>
          <Input id="impact" name="impact" type="number" min={1} max={10} defaultValue={initial?.impact ?? 7} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="effort">Effort (1–10)</Label>
          <Input id="effort" name="effort" type="number" min={1} max={10} defaultValue={initial?.effort ?? 5} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="priority">Priority</Label>
        <Select value={priority} onValueChange={v => setPriority(v as InitiativePriority)}>
          <SelectTrigger id="priority">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(PRIORITY_LABELS) as InitiativePriority[]).map(p => (
              <SelectItem key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button type="submit">{initial ? 'Save changes' : 'Add initiative'}</Button>
        {onDelete && (
          <Button type="button" variant="destructive" size="icon" onClick={onDelete} aria-label="Delete">
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </form>
  );
}
