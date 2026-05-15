import type { PersistedTimer } from '@/state/timersReducer';

const STORAGE_KEY = 'multi-timer:v1';

export function loadTimers(): PersistedTimer[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as PersistedTimer[];
  } catch {
    return null;
  }
}

export function saveTimers(timers: PersistedTimer[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(timers));
  } catch {
    // ignore quota / privacy errors
  }
}
