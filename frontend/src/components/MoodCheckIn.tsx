import { v4 as uuidv4 } from 'uuid';
import { Smile } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { formatRelativeTime } from '@/lib/storage';
import type { Decision, MoodEntry } from '@/types';
import { MOOD_LABELS } from '@/types';
import { useState } from 'react';

interface Props {
  decision: Decision;
  onChange: (decision: Decision) => void;
}

export function MoodCheckIn({ decision, onChange }: Props) {
  const [mood, setMood] = useState<MoodEntry['mood']>(3);
  const [note, setNote] = useState('');

  const addEntry = () => {
    const entry: MoodEntry = {
      id: uuidv4(),
      mood,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
    onChange({ ...decision, moodEntries: [entry, ...decision.moodEntries] });
    setNote('');
    setMood(3);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Smile className="h-4 w-4 text-primary" />
            Emotional Check-in
          </CardTitle>
          <CardDescription>Track how you feel about this decision over time — no judgment, just clarity.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="mb-3 block">
              Current mood: <strong>{MOOD_LABELS[mood]}</strong>
            </Label>
            <Slider
              min={1}
              max={5}
              step={1}
              value={[mood]}
              onValueChange={([v]) => setMood(v as MoodEntry['mood'])}
              aria-label="Mood level"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>Anxious</span>
              <span>Calm</span>
            </div>
          </div>
          <Textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="What's on your mind about this decision right now?"
            className="font-reflect min-h-[100px]"
          />
          <Button onClick={addEntry} disabled={!note.trim()}>
            Save check-in
          </Button>
        </CardContent>
      </Card>

      {decision.moodEntries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent check-ins</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {decision.moodEntries.slice(0, 5).map(entry => (
              <div key={entry.id} className="p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>{MOOD_LABELS[entry.mood]}</span>
                  <span>{formatRelativeTime(entry.createdAt)}</span>
                </div>
                <p className="text-sm font-reflect">{entry.note}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
