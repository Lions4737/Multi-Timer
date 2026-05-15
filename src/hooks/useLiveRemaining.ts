'use client';

import { useEffect, useRef, useState } from 'react';
import type { TimerState } from '@/state/timersReducer';

// Drives a rAF loop while the timer is running and returns the
// current displayed remaining time in ms. When not running, returns
// the static remainingMs from state.
export function useLiveRemaining(timer: TimerState): number {
  const [display, setDisplay] = useState(timer.remainingMs);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (timer.status !== 'running' || timer.startedAt == null) {
      setDisplay(timer.remainingMs);
      return;
    }
    const startedAt = timer.startedAt;
    const base = timer.remainingMs;

    const tick = () => {
      const elapsed = performance.now() - startedAt;
      const next = Math.max(0, base - elapsed);
      setDisplay(next);
      if (next > 0) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [timer.status, timer.startedAt, timer.remainingMs]);

  return display;
}
