'use client';

import { useState } from 'react';
import { useTimers } from '@/state/TimersContext';
import { MAX_TIMERS } from '@/state/timersReducer';
import { TimerCard } from './TimerCard';
import { AddTimerCard } from './AddTimerCard';
import styles from './TimerGrid.module.css';

export function TimerGrid() {
  const { state, dispatch } = useTimers();
  const canAdd = state.timers.length < MAX_TIMERS;
  const [draggedId, setDraggedId] = useState<string | null>(null);

  return (
    <div className={styles.grid}>
      {state.timers.map((timer) => (
        <TimerCard
          key={timer.id}
          timer={timer}
          isDragging={draggedId === timer.id}
          onDragStart={() => setDraggedId(timer.id)}
          onDragEnd={() => setDraggedId(null)}
          onDropOn={(fromId) => {
            if (fromId && fromId !== timer.id) {
              dispatch({ type: 'reorder', fromId, toId: timer.id });
            }
          }}
        />
      ))}
      {canAdd && <AddTimerCard />}
    </div>
  );
}
