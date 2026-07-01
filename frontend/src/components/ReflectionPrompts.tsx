import { MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { REFLECTION_PROMPTS } from '@/lib/timeline';

interface Props {
  onInsert: (prompt: string) => void;
}

export function ReflectionPrompts({ onInsert }: Props) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageCircle className="h-4 w-4 text-primary" />
          Reflection prompts
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {REFLECTION_PROMPTS.map(prompt => (
          <Button
            key={prompt}
            variant="ghost"
            className="w-full justify-start h-auto py-2 px-3 text-left font-reflect text-sm whitespace-normal"
            onClick={() => onInsert(prompt)}
          >
            {prompt}
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}
