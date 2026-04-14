// Notification API wrapper pour les transitions de phase.
// Même approche défensive que feedback.ts : feature-detection, try-catch,
// fail silencieux si l'API est indisponible ou la permission refusée.

import type { Phase } from '@/types/session';
import { PHASE_LABELS } from '@/lib/phaseColors';
import { formatInterval } from '@/lib/presets';

let lastNotification: Notification | null = null;

function canNotify(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/**
 * Demande la permission de notification. Idempotent : si déjà accordée ou
 * refusée, le navigateur ne re-prompt pas.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!canNotify()) return false;
  try {
    const result = await Notification.requestPermission();
    return result === 'granted';
  } catch (err) {
    console.warn('[Fract] Notification.requestPermission() threw:', err);
    return false;
  }
}

/**
 * Affiche une notification de transition de phase. Remplace la précédente
 * grâce au tag fixe (pas d'empilement).
 */
export function showPhaseNotification(
  phase: Phase,
  durationSeconds: number,
  rep: number,
  totalReps: number,
): void {
  if (!canNotify() || Notification.permission !== 'granted') return;

  const title = `Fract — ${PHASE_LABELS[phase]}`;
  const body =
    phase === 'done'
      ? `Séance terminée ! ${rep}/${totalReps} intervalles`
      : `${formatInterval(durationSeconds)} — ${rep}/${totalReps}`;

  try {
    lastNotification = new Notification(title, {
      body,
      tag: 'fract-session',
      silent: true,
      icon: '/icons/icon-192.png',
    });
  } catch (err) {
    console.warn('[Fract] new Notification() threw:', err);
  }
}

/**
 * Ferme la notification de session en cours (si elle existe).
 */
export function closeSessionNotification(): void {
  if (lastNotification) {
    try {
      lastNotification.close();
    } catch {
      // idempotent
    }
    lastNotification = null;
  }
}
