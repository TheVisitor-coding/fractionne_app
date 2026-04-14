// Vibration uniquement. Fail silencieux : iOS Safari ne supporte pas la
// Vibration API, donc on tente l'appel et on l'ignore si la plateforme le
// refuse.

export const VIBRATION_PATTERNS = {
  phaseTransition: [200, 100, 200],
  sessionEnd: [300, 100, 300, 100, 500],
  countdownTick: [100],
} as const;

export function vibrate(pattern: number | readonly number[]): void {
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  navigator.vibrate(pattern as number | number[]);
}

export function stopVibration(): void {
  if (typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  navigator.vibrate(0);
}
