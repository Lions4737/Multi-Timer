// Lightweight Web Audio beep alarm — no mp3 asset needed.
// Plays a short repeating tone until stopped or the safety timeout fires.

const SAFETY_TIMEOUT_MS = 30_000;

interface ActiveAlarm {
  ctx: AudioContext;
  intervalId: ReturnType<typeof setInterval>;
  safetyId: ReturnType<typeof setTimeout>;
}

const active = new Map<string, ActiveAlarm>();

function playBeep(ctx: AudioContext) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 880;
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.01);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.45);
}

export function startAlarm(id: string): void {
  if (typeof window === 'undefined') return;
  if (active.has(id)) return;

  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return;

  const ctx = new AC();
  // Resume in case the browser left it suspended.
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  playBeep(ctx);
  const intervalId = setInterval(() => playBeep(ctx), 700);
  const safetyId = setTimeout(() => stopAlarm(id), SAFETY_TIMEOUT_MS);

  active.set(id, { ctx, intervalId, safetyId });
}

export function stopAlarm(id: string): void {
  const entry = active.get(id);
  if (!entry) return;
  clearInterval(entry.intervalId);
  clearTimeout(entry.safetyId);
  entry.ctx.close().catch(() => {});
  active.delete(id);
}

export function stopAllAlarms(): void {
  for (const id of Array.from(active.keys())) stopAlarm(id);
}
