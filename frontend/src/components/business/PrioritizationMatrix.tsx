import { useMemo } from 'react';
import type { StrategicInitiative } from '@/types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface Props {
  initiatives: StrategicInitiative[];
  onSelect?: (id: string) => void;
  selectedId?: string;
}

export function PrioritizationMatrix({ initiatives, onSelect, selectedId }: Props) {
  const positioned = useMemo(
    () =>
      initiatives.map(i => ({
        ...i,
        x: ((i.effort - 1) / 9) * 100,
        y: 100 - ((i.impact - 1) / 9) * 100,
      })),
    [initiatives],
  );

  return (
    <div className="relative w-full aspect-square max-w-lg mx-auto border rounded-xl bg-muted/20 overflow-hidden">
      <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 pointer-events-none">
        <div className="border-r border-b border-dashed border-border/60 bg-emerald-500/5" />
        <div className="border-b border-dashed border-border/60 bg-amber-500/5" />
        <div className="border-r border-dashed border-border/60 bg-slate-500/5" />
        <div className="bg-rose-500/5" />
      </div>
      <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] font-medium text-muted-foreground">
        High impact
      </div>
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-medium text-muted-foreground">
        Low impact
      </div>
      <div className="absolute left-2 top-1/2 -translate-y-1/2 -rotate-90 text-[10px] font-medium text-muted-foreground origin-center">
        Low effort
      </div>
      <div className="absolute right-2 top-1/2 -translate-y-1/2 rotate-90 text-[10px] font-medium text-muted-foreground origin-center">
        High effort
      </div>
      <div className="absolute inset-4">
        {positioned.map(i => (
          <button
            key={i.id}
            type="button"
            onClick={() => onSelect?.(i.id)}
            className={cn(
              'absolute -translate-x-1/2 -translate-y-1/2 max-w-[120px] transition-transform hover:scale-105',
              selectedId === i.id && 'ring-2 ring-primary ring-offset-2 rounded-lg',
            )}
            style={{ left: `${i.x}%`, top: `${i.y}%` }}
            title={i.title}
          >
            <Badge
              variant={i.impact >= 7 && i.effort <= 5 ? 'default' : 'secondary'}
              className="text-[10px] truncate max-w-full block"
            >
              {i.title}
            </Badge>
          </button>
        ))}
      </div>
      {initiatives.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          Add initiatives to map impact vs effort
        </div>
      )}
    </div>
  );
}
