// Vibration API wrapper. Fail silencieux sur iOS Safari (API absente) et
// best-effort sur Android — log un warning si l'appel échoue pour faciliter
// le diagnostic en standalone PWA (remote DevTools).

export const VIBRATION_PATTERNS = {
  phaseTransition: [200, 100, 200],
  sessionEnd: [300, 100, 300, 100, 500],
  countdownTick: [100],
} as const;

export const VIBRATION_DURATIONS = {
  tap: 50, // feedback bouton — 12ms était imperceptible sur la plupart des moteurs Android
} as const;

function canVibrate(): boolean {
  return typeof navigator !== 'undefined' && 'vibrate' in navigator;
}

export function vibrate(pattern: number | readonly number[]): boolean {
  if (!canVibrate()) return false;
  try {
    const ok = navigator.vibrate(pattern as number | number[]);
    if (!ok) {
      console.warn('[Fract] vibrate() returned false — pattern:', pattern);
    }
    return ok;
  } catch (err) {
    console.warn('[Fract] vibrate() threw:', err);
    return false;
  }
}

export function stopVibration(): void {
  if (!canVibrate()) return;
  try {
    navigator.vibrate(0);
  } catch {
    // idempotent
  }
}
