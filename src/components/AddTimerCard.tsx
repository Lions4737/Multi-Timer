'use client';

import { useTimers } from '@/state/TimersContext';
import styles from './AddTimerCard.module.css';

export function AddTimerCard() {
  const { dispatch } = useTimers();

  return (
    <button
      type="button"
      className={styles.card}
      onClick={() => dispatch({ type: 'add' })}
      aria-label="Add timer"
    >
      <span className={styles.plus} aria-hidden="true">
        +
      </span>
      <span className={styles.label}>Add Timer</span>
    </button>
  );
}
