import { useCallback, useEffect, useRef, useState } from 'react';
import type { Decision } from '@/types';
import { autoPromoteStatus, saveDecisionImmediate } from '@/lib/storage';
import { scheduleSync } from '@/lib/sync';

export function usePersistDecision(initial: Decision | null) {
  const [decision, setDecision] = useState<Decision | null>(initial);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const pendingRef = useRef<Decision | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setDecision(initial);
  }, [initial?.id]);

  const flush = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (pendingRef.current) {
      saveDecisionImmediate(pendingRef.current);
      pendingRef.current = null;
      setSaveStatus('saved');
      scheduleSync();
    }
  }, []);

  useEffect(() => {
    const onBeforeUnload = () => flush();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      flush();
    };
  }, [flush]);

  const persist = useCallback(
    (next: Decision) => {
      const promoted = autoPromoteStatus(next);
      setDecision(promoted);
      pendingRef.current = promoted;
      setSaveStatus('saving');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (pendingRef.current) {
          saveDecisionImmediate(pendingRef.current);
          pendingRef.current = null;
          scheduleSync();
        }
        setSaveStatus('saved');
      }, 350);
    },
    [],
  );

  return { decision, setDecision, persist, saveStatus, flush };
}
