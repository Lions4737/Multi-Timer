'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type ReactNode,
} from 'react';
import {
  reducer,
  toPersisted,
  fromPersisted,
  createTimer,
  type Action,
  type AppState,
} from './timersReducer';
import { loadTimers, saveTimers } from '@/utils/storage';

interface TimersContextValue {
  state: AppState;
  dispatch: Dispatch<Action>;
}

const TimersContext = createContext<TimersContextValue | null>(null);

const INITIAL_STATE: AppState = { timers: [] };

export function TimersProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const hydratedRef = useRef(false);

  // Hydrate from localStorage on mount.
  useEffect(() => {
    const persisted = loadTimers();
    if (persisted && persisted.length > 0) {
      dispatch({ type: 'init', timers: fromPersisted(persisted) });
    } else {
      // First-time visit: start with one default timer.
      dispatch({ type: 'init', timers: [createTimer('Timer 1')] });
    }
    hydratedRef.current = true;
  }, []);

  // Persist on every state change (after hydration).
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveTimers(toPersisted(state.timers));
  }, [state.timers]);

  const value = useMemo(() => ({ state, dispatch }), [state]);

  return <TimersContext.Provider value={value}>{children}</TimersContext.Provider>;
}

export function useTimers(): TimersContextValue {
  const ctx = useContext(TimersContext);
  if (!ctx) throw new Error('useTimers must be used inside TimersProvider');
  return ctx;
}
