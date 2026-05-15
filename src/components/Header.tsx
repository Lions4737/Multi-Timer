'use client';

import { useTimers } from '@/state/TimersContext';
import styles from './Header.module.css';

export function Header() {
  const { state, dispatch } = useTimers();

  const hasRunning = state.timers.some((t) => t.status === 'running');
  const hasPaused = state.timers.some(
    (t) => t.status === 'paused' && t.remainingMs > 0,
  );

  const onStopAll = () => dispatch({ type: 'stopAll', now: performance.now() });
  const onResumeAll = () => dispatch({ type: 'resumeAll', now: performance.now() });

  return (
    <header className={styles.header}>
      <h1 className={styles.title}>Multi-Timer</h1>
      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.button} ${styles.danger}`}
          onClick={onStopAll}
          disabled={!hasRunning}
        >
          Stop All
        </button>
        <button
          type="button"
          className={`${styles.button} ${styles.success}`}
          onClick={onResumeAll}
          disabled={!hasPaused}
        >
          Resume All
        </button>
      </div>
    </header>
  );
}
