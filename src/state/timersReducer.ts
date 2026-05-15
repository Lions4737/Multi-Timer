export type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface TimerState {
  id: string;
  label: string;
  durationMs: number;
  remainingMs: number;
  resetTargetMs: number;
  status: TimerStatus;
  startedAt: number | null;
}

export interface PersistedTimer {
  id: string;
  label: string;
  durationMs: number;
}

export interface AppState {
  timers: TimerState[];
}

export const DEFAULT_DURATION_MS = 30 * 60 * 1000;
export const MAX_TIMERS = 9;

export type Action =
  | { type: 'init'; timers: TimerState[] }
  | { type: 'add' }
  | { type: 'remove'; id: string }
  | { type: 'rename'; id: string; label: string }
  | { type: 'setDuration'; id: string; durationMs: number }
  | { type: 'setRemaining'; id: string; remainingMs: number }
  | { type: 'start'; id: string; now: number }
  | { type: 'pause'; id: string; now: number }
  | { type: 'reset'; id: string }
  | { type: 'finish'; id: string }
  | { type: 'reorder'; fromId: string; toId: string }
  | { type: 'stopAll'; now: number }
  | { type: 'resumeAll'; now: number }
  | { type: 'resetAll' };

function resetTarget(timer: TimerState): number {
  return timer.resetTargetMs ?? timer.durationMs;
}

function genId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function nextLabel(timers: TimerState[]): string {
  let n = timers.length + 1;
  const taken = new Set(timers.map((t) => t.label));
  while (taken.has(`Timer ${n}`)) n += 1;
  return `Timer ${n}`;
}

export function createTimer(label?: string, durationMs = DEFAULT_DURATION_MS): TimerState {
  return {
    id: genId(),
    label: label ?? 'Timer',
    durationMs,
    remainingMs: durationMs,
    resetTargetMs: durationMs,
    status: 'idle',
    startedAt: null,
  };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'init':
      return { timers: action.timers.slice(0, MAX_TIMERS) };

    case 'add': {
      if (state.timers.length >= MAX_TIMERS) return state;
      const label = nextLabel(state.timers);
      return { timers: [...state.timers, createTimer(label)] };
    }

    case 'remove':
      return { timers: state.timers.filter((t) => t.id !== action.id) };

    case 'rename':
      return {
        timers: state.timers.map((t) =>
          t.id === action.id ? { ...t, label: action.label } : t,
        ),
      };

    case 'setDuration':
      return {
        timers: state.timers.map((t) => {
          if (t.id !== action.id) return t;
          const dur = Math.max(0, action.durationMs);
          return {
            ...t,
            durationMs: dur,
            remainingMs: dur,
            resetTargetMs: dur,
            status: 'idle',
            startedAt: null,
          };
        }),
      };

    case 'setRemaining':
      // Adjust remaining time without changing the reset target captured at start.
      return {
        timers: state.timers.map((t) => {
          if (t.id !== action.id) return t;
          if (t.status !== 'paused') return t;
          const rem = Math.max(0, action.remainingMs);
          return { ...t, remainingMs: rem };
        }),
      };

    case 'start':
      return {
        timers: state.timers.map((t) => {
          if (t.id !== action.id) return t;
          if (t.status === 'running' || t.status === 'finished') return t;
          if (t.remainingMs <= 0) return t;
          return {
            ...t,
            status: 'running',
            startedAt: action.now,
            resetTargetMs: t.status === 'idle' ? t.remainingMs : resetTarget(t),
          };
        }),
      };

    case 'pause':
      return {
        timers: state.timers.map((t) => {
          if (t.id !== action.id) return t;
          if (t.status !== 'running' || t.startedAt == null) return t;
          const elapsed = action.now - t.startedAt;
          const remaining = Math.max(0, t.remainingMs - elapsed);
          return { ...t, status: 'paused', remainingMs: remaining, startedAt: null };
        }),
      };

    case 'reset':
      return {
        timers: state.timers.map((t) =>
          t.id === action.id
            ? { ...t, remainingMs: resetTarget(t), status: 'idle', startedAt: null }
            : t,
        ),
      };

    case 'finish':
      return {
        timers: state.timers.map((t) =>
          t.id === action.id
            ? { ...t, status: 'finished', remainingMs: 0, startedAt: null }
            : t,
        ),
      };

    case 'reorder': {
      const fromIdx = state.timers.findIndex((t) => t.id === action.fromId);
      const toIdx = state.timers.findIndex((t) => t.id === action.toId);
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return state;
      const next = [...state.timers];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { timers: next };
    }

    case 'stopAll':
      return {
        timers: state.timers.map((t) => {
          if (t.status !== 'running' || t.startedAt == null) return t;
          const elapsed = action.now - t.startedAt;
          const remaining = Math.max(0, t.remainingMs - elapsed);
          return { ...t, status: 'paused', remainingMs: remaining, startedAt: null };
        }),
      };

    case 'resumeAll':
      return {
        timers: state.timers.map((t) => {
          if (t.status !== 'paused' || t.remainingMs <= 0) return t;
          return { ...t, status: 'running', startedAt: action.now };
        }),
      };

    case 'resetAll':
      return {
        timers: state.timers.map((t) => ({
          ...t,
          remainingMs: resetTarget(t),
          status: 'idle',
          startedAt: null,
        })),
      };

    default:
      return state;
  }
}

export function toPersisted(timers: TimerState[]): PersistedTimer[] {
  return timers.map(({ id, label, durationMs }) => ({ id, label, durationMs }));
}

export function fromPersisted(persisted: PersistedTimer[]): TimerState[] {
  return persisted.map((p) => ({
    id: p.id,
    label: p.label,
    durationMs: p.durationMs,
    remainingMs: p.durationMs,
    resetTargetMs: p.durationMs,
    status: 'idle',
    startedAt: null,
  }));
}
