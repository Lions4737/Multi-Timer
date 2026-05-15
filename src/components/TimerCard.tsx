'use client';

import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { TimerState } from '@/state/timersReducer';
import { useTimers } from '@/state/TimersContext';
import { useLiveRemaining } from '@/hooks/useLiveRemaining';
import { startAlarm, stopAlarm } from '@/utils/alarm';
import { ScrollableTime } from './ScrollableTime';
import styles from './TimerCard.module.css';

interface Props {
  timer: TimerState;
  isDragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDropOn: (fromId: string) => void;
}

export function TimerCard({
  timer,
  isDragging,
  onDragStart,
  onDragEnd,
  onDropOn,
}: Props) {
  const { dispatch } = useTimers();
  const display = useLiveRemaining(timer);
  const [labelEditing, setLabelEditing] = useState(false);
  const [labelDraft, setLabelDraft] = useState(timer.label);
  const [isDragOver, setIsDragOver] = useState(false);
  const firedRef = useRef(false);

  // Trigger 'finish' once when running display crosses 0.
  useEffect(() => {
    if (timer.status === 'running' && display <= 0 && !firedRef.current) {
      firedRef.current = true;
      dispatch({ type: 'finish', id: timer.id });
      startAlarm(timer.id);
      if (
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(`${timer.label} finished`);
        } catch {
          // ignore
        }
      }
    }
    if (timer.status !== 'finished') {
      firedRef.current = false;
    }
  }, [display, timer.status, timer.id, timer.label, dispatch]);

  useEffect(() => {
    if (timer.status !== 'finished') {
      stopAlarm(timer.id);
    }
  }, [timer.status, timer.id]);

  useEffect(() => {
    setLabelDraft(timer.label);
  }, [timer.label]);

  const onStartPause = () => {
    if (timer.status === 'running') {
      dispatch({ type: 'pause', id: timer.id, now: performance.now() });
    } else if (timer.status === 'idle' || timer.status === 'paused') {
      dispatch({ type: 'start', id: timer.id, now: performance.now() });
    }
  };

  const onReset = () => {
    stopAlarm(timer.id);
    dispatch({ type: 'reset', id: timer.id });
  };

  const onDelete = () => {
    if (timer.status === 'running') {
      const ok = window.confirm(`Delete "${timer.label}"? It is currently running.`);
      if (!ok) return;
    }
    stopAlarm(timer.id);
    dispatch({ type: 'remove', id: timer.id });
  };

  const onStopAlarm = () => {
    onReset();
  };

  const commitLabel = () => {
    const next = labelDraft.trim() || timer.label;
    if (next !== timer.label) {
      dispatch({ type: 'rename', id: timer.id, label: next });
    }
    setLabelEditing(false);
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('text/plain', timer.id);
    e.dataTransfer.effectAllowed = 'move';
    onDragStart();
  };

  const handleDragEnd = () => {
    setIsDragOver(false);
    onDragEnd();
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!isDragging) setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const fromId = e.dataTransfer.getData('text/plain');
    if (fromId) onDropOn(fromId);
  };

  const isFinished = timer.status === 'finished';
  const isRunning = timer.status === 'running';
  const isPaused = timer.status === 'paused';
  const isIdle = timer.status === 'idle';
  // Editable when idle (configures duration) or paused (adjusts remaining
  // before resuming). Reset returns to the time captured when starting.
  const editable = isIdle || isPaused;
  const shown = isIdle ? timer.remainingMs : display;
  const startLabel = isRunning ? 'Stop' : isPaused ? 'Resume' : 'Start';
  const startVariant = isRunning
    ? styles.danger
    : isPaused
      ? styles.success
      : styles.primary;

  return (
    <div
      draggable={!labelEditing}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`${styles.card} ${isFinished ? styles.finished : ''} ${
        isRunning ? styles.running : ''
      } ${isDragging ? styles.dragging : ''} ${isDragOver ? styles.dragOver : ''}`}
    >
      <div className={styles.topRow}>
        {labelEditing ? (
          <input
            className={styles.labelInput}
            value={labelDraft}
            onChange={(e) => setLabelDraft(e.target.value)}
            onBlur={commitLabel}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitLabel();
              if (e.key === 'Escape') {
                setLabelDraft(timer.label);
                setLabelEditing(false);
              }
            }}
            autoFocus
            aria-label="Timer label"
          />
        ) : (
          <button
            type="button"
            className={styles.label}
            onClick={() => setLabelEditing(true)}
            title="Click to rename"
          >
            {timer.label}
          </button>
        )}
        <button
          type="button"
          className={styles.delete}
          onClick={onDelete}
          aria-label={`Delete ${timer.label}`}
          title="Delete timer"
        >
          ×
        </button>
      </div>

      <div className={styles.display} aria-live="polite">
        <ScrollableTime
          ms={shown}
          editable={editable}
          onChange={(ms) => {
            if (isPaused) {
              dispatch({ type: 'setRemaining', id: timer.id, remainingMs: ms });
            } else {
              dispatch({ type: 'setDuration', id: timer.id, durationMs: ms });
            }
          }}
        />
      </div>

      <div className={styles.controls}>
        {isFinished ? (
          <button
            type="button"
            className={`${styles.controlButton} ${styles.danger}`}
            onClick={onStopAlarm}
          >
            Stop Alarm
          </button>
        ) : (
          <>
            <button
              type="button"
              className={`${styles.controlButton} ${startVariant}`}
              onClick={onStartPause}
              disabled={!isRunning && timer.remainingMs <= 0}
            >
              {startLabel}
            </button>
            <button
              type="button"
              className={`${styles.controlButton} ${styles.secondary}`}
              onClick={onReset}
            >
              Reset
            </button>
          </>
        )}
      </div>
    </div>
  );
}
