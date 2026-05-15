'use client';

import { useCallback, useEffect, useRef, type KeyboardEvent } from 'react';
import { hmsToMs, msToHms } from '@/utils/format';
import styles from './ScrollableTime.module.css';

interface Props {
  ms: number;
  editable: boolean;
  onChange: (ms: number) => void;
}

type SectionKey = 'h' | 'm' | 's';

const SECTION_MAX: Record<SectionKey, number> = {
  h: 23,
  m: 59,
  s: 59,
};

function bumpSection(
  current: { h: number; m: number; s: number },
  key: SectionKey,
  delta: number,
): { h: number; m: number; s: number } {
  const max = SECTION_MAX[key];
  const span = max + 1;
  const next = (current[key] + delta + span * 2) % span;
  return { ...current, [key]: next };
}

export function ScrollableTime({ ms, editable, onChange }: Props) {
  const parts = msToHms(ms);

  const bump = useCallback(
    (key: SectionKey, delta: number) => {
      if (!editable) return;
      const next = bumpSection(parts, key, delta);
      onChange(hmsToMs(next.h, next.m, next.s));
    },
    [parts, editable, onChange],
  );

  return (
    <div className={`${styles.time} ${editable ? styles.editable : ''}`}>
      <Section
        value={parts.h}
        editable={editable}
        onBump={(d) => bump('h', d)}
        label="Hours"
        max={SECTION_MAX.h}
      />
      <span className={styles.colon}>:</span>
      <Section
        value={parts.m}
        editable={editable}
        onBump={(d) => bump('m', d)}
        label="Minutes"
        max={SECTION_MAX.m}
      />
      <span className={styles.colon}>:</span>
      <Section
        value={parts.s}
        editable={editable}
        onBump={(d) => bump('s', d)}
        label="Seconds"
        max={SECTION_MAX.s}
      />
    </div>
  );
}

interface SectionProps {
  value: number;
  editable: boolean;
  onBump: (delta: number) => void;
  label: string;
  max: number;
}

function Section({ value, editable, onBump, label, max }: SectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const onBumpRef = useRef(onBump);
  onBumpRef.current = onBump;

  // React attaches `onWheel` as a passive listener, so preventDefault is a
  // no-op. Wire it up manually with passive:false so the page does not
  // scroll while the wheel is over a section.
  useEffect(() => {
    if (!editable) return;
    const el = ref.current;
    if (!el) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      if (e.deltaY === 0) return;
      onBumpRef.current(e.deltaY > 0 ? -1 : 1);
    };
    el.addEventListener('wheel', handler, { passive: false });
    return () => el.removeEventListener('wheel', handler);
  }, [editable]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!editable) return;
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onBump(1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onBump(-1);
    }
  };

  const pad = value.toString().padStart(2, '0');

  return (
    <div
      ref={ref}
      className={`${styles.section} ${editable ? styles.sectionEditable : ''}`}
      role={editable ? 'spinbutton' : undefined}
      tabIndex={editable ? 0 : -1}
      aria-label={editable ? label : undefined}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      onKeyDown={onKeyDown}
    >
      {editable && (
        <button
          type="button"
          className={styles.chev}
          onClick={() => onBump(1)}
          tabIndex={-1}
          aria-hidden="true"
        >
          ▲
        </button>
      )}
      <span className={styles.value}>{pad}</span>
      {editable && (
        <button
          type="button"
          className={styles.chev}
          onClick={() => onBump(-1)}
          tabIndex={-1}
          aria-hidden="true"
        >
          ▼
        </button>
      )}
    </div>
  );
}
