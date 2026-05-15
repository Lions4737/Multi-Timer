# Multi-Timer — Design Document

## 1. Overview

A web app that lets the user run multiple countdown timers simultaneously on a single screen. Timers can be freely added and removed from the UI. There is no hard cap on the number of timers — if they exceed what fits on screen, the page scrolls vertically while keeping every timer card at a fixed size. Global stop / resume controls operate on all timers at once.

Reference UI: https://webclock.online/ja/multiple-timers

## 2. Functional Requirements

### 2.1 Per-Timer Features
Each timer is independent and has:
- A remaining-time display (`HH:MM:SS`).
- Start / Pause toggle button.
- Reset button (restores the configured duration).
- Time configuration UI (hours / minutes / seconds; optional presets).
- Editable label (e.g. "Timer 1").
- A delete button (small `×` icon on the card) that removes only this timer.

Timer-end behavior:
- The timer stops at 0 and is visually highlighted (background color change + subtle blink).
- An alarm sound plays until dismissed.
- Browser notification fires if permission has been granted.

### 2.2 Adding / Removing Timers
- **Add**: A dedicated "Add Timer" card (`+`) is rendered as the last item inside the timer grid itself (not in the header). Clicking it appends a new timer with default settings.
- **Remove**: Each timer card has a `×` button in its corner. Clicking it removes that specific timer (a confirmation dialog appears only if the timer is currently running).
- **Limits**:
  - Minimum: 0 timers (the grid then shows only the `+` card).
  - Maximum: no hard cap. A soft cap (e.g. 50) may be enforced to prevent accidental performance issues.

### 2.3 Layout
- Grid layout with a **fixed card size** regardless of count.
- Up to 3 columns on desktop; fewer columns at smaller breakpoints.
- The `+` card is always positioned after the last timer in the grid.
- When the total height exceeds the viewport, the page scrolls vertically. Cards never shrink to fit.
- Responsive breakpoints:
  - Desktop (≥ 1024px): 3 columns.
  - Tablet (768–1023px): 2 columns.
  - Mobile (< 768px): 1 column.

### 2.4 Global Controls (Header)
- **Stop All**: Pauses every running timer.
- **Resume All**: Resumes every paused timer (timers at 0 are skipped).
- **Reset All**: Restores all timers to their configured durations (confirmation dialog required).

### 2.5 Time Configuration
- Opened from a gear / clock icon on the timer card.
- Inputs for hours (0–23), minutes (0–59), seconds (0–59).
- Optional preset buttons: 1 min / 3 min / 5 min / 10 min / 30 min / 1 hour.

## 3. Non-Functional Requirements

- **Browser support**: latest Chrome / Edge / Safari / Firefox.
- **Offline**: Runs as a static-export Next.js site; no backend required.
- **Persistence**: Timer configuration (count, durations, labels) is saved to `localStorage` and restored on reload.
- **Drift resistance**: Remaining time is computed from `performance.now()` deltas, not `setInterval` ticks, so the timer stays accurate when the tab is backgrounded.
- **Accessibility**: All controls are keyboard-operable with appropriate ARIA labels.
- **Language**: English-only UI for v1.

## 4. Screen Layout

```
┌──────────────────────────────────────────────────────────┐
│ Multi-Timer            [Stop All] [Resume All] [Reset]   │
├──────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                │
│  │ Timer 1×│  │ Timer 2×│  │ Timer 3×│                │
│  │ 00:05:00 │  │ 00:10:00 │  │ 00:25:00 │                │
│  │ ▶ ⟲ ⚙   │  │ ▶ ⟲ ⚙   │  │ ▶ ⟲ ⚙   │                │
│  └──────────┘  └──────────┘  └──────────┘                │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                │
│  │ Timer 4×│  │ Timer 5×│  │   +      │                │
│  │ ...      │  │ ...      │  │ Add Timer│                │
│  └──────────┘  └──────────┘  └──────────┘                │
│                                                          │
│  (scrolls vertically if more timers are added)           │
└──────────────────────────────────────────────────────────┘
```

## 5. Tech Stack

| Area | Choice | Notes |
| --- | --- | --- |
| Framework | **Next.js 14+ (App Router)** | React-based, modern routing, easy static export |
| Language | TypeScript | Type safety |
| Rendering | Static export (`output: 'export'`) | No server needed; deploy as static site |
| Styling | CSS Modules (or Tailwind CSS) | Component-scoped |
| State management | React `useReducer` + Context | No external library required |
| Persistence | `localStorage` | Single-device only |
| Audio | `HTMLAudioElement` + bundled mp3 | No external CDN |
| Deploy target | GitHub Pages / Vercel | Static hosting |

## 6. Data Model

```ts
type TimerStatus = 'idle' | 'running' | 'paused' | 'finished';

interface TimerState {
  id: string;               // uuid
  label: string;            // "Timer 1"
  durationMs: number;       // configured duration
  remainingMs: number;      // remaining at the moment of last pause / start
  status: TimerStatus;
  startedAt: number | null; // performance.now() captured at start
}

interface AppState {
  timers: TimerState[];     // 0..N
}
```

## 7. Component Breakdown

- `app/page.tsx` — Top-level page; hosts the app shell.
- `components/Header.tsx` — Title plus global controls (Stop All / Resume All / Reset All).
- `components/TimerGrid.tsx` — Renders the timer cards followed by the `AddTimerCard`.
- `components/TimerCard.tsx` — A single timer: display, controls, delete button (`×`), settings icon.
- `components/AddTimerCard.tsx` — The `+` card rendered as the last grid item.
- `components/TimeSettingsDialog.tsx` — Modal for editing duration.
- `hooks/useTimer.ts` — `requestAnimationFrame`-driven remaining-time computation.
- `state/timersReducer.ts` — Pure reducer for all timer operations.
- `utils/format.ts` — `ms` → `HH:MM:SS` formatting.
- `utils/storage.ts` — `localStorage` load / save helpers.

## 8. Core Logic

### 8.1 Computing Remaining Time
- On start: capture `startedAt = performance.now()`; keep `remainingMs` snapshot.
- Animation loop (`requestAnimationFrame`):
  - `elapsed = performance.now() - startedAt`
  - `display = remainingMs - elapsed`
  - When `display <= 0`: transition to `finished`, trigger alarm.
- On pause: `remainingMs -= performance.now() - startedAt; startedAt = null`.

### 8.2 Adding a Timer
- Append a new `TimerState` with default duration (e.g. 5 minutes) and `status: 'idle'`.
- The new card appears immediately before the `+` card.

### 8.3 Removing a Timer
- If `status === 'running'`, show a confirmation dialog first.
- Otherwise remove immediately.
- Removing the last timer leaves the grid showing only the `+` card.

### 8.4 Global Operations
- **Stop All**: For every timer with `status === 'running'`, transition to `paused`.
- **Resume All**: For every timer with `status === 'paused'`, transition to `running`.
- **Reset All**: After confirmation, every timer's `remainingMs` is restored to its `durationMs` and `status` becomes `idle`.

## 9. Alarm Behavior
- Default sound: short bundled mp3 (~1s) on loop.
- Auto-stops after 30 seconds as a safety net.
- A "Stop Alarm" button appears on the finished timer card.

## 10. Out of Scope (Future Work)
- Per-timer color / category tagging.
- Stopwatch (count-up) mode.
- Export / import of timer presets.
- Cross-device sync.
- Internationalization beyond English.

## 11. Directory Layout

```
Multi-Timer/
├── DESIGN.md
├── README.md
├── next.config.mjs
├── package.json
├── tsconfig.json
├── public/
│   └── alarm.mp3
└── src/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx
    │   └── globals.css
    ├── components/
    │   ├── Header.tsx
    │   ├── TimerGrid.tsx
    │   ├── TimerCard.tsx
    │   ├── AddTimerCard.tsx
    │   └── TimeSettingsDialog.tsx
    ├── hooks/
    │   └── useTimer.ts
    ├── state/
    │   ├── TimersContext.tsx
    │   └── timersReducer.ts
    ├── styles/
    │   └── *.module.css
    └── utils/
        ├── format.ts
        └── storage.ts
```
