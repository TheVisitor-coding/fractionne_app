// Wrapper Wake Lock API.
// L'OS Android révoque automatiquement le wake lock quand l'onglet passe
// en background ; il FAUT le réacquérir sur `visibilitychange` si la
// session est toujours active, sinon l'écran s'éteint au retour au premier
// plan. Voir TECH-NOTES.md §Wake Lock.

let wakeLock: WakeLockSentinel | null = null;

function isSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

export async function acquireWakeLock(): Promise<void> {
  if (!isSupported()) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => {
      // La référence n'est plus utilisable une fois released — le hook
      // appellera acquireWakeLock() à nouveau via visibilitychange.
      wakeLock = null;
    });
  } catch (err) {
    // NotAllowedError (onglet caché au moment de la requête), etc.
    // On ignore silencieusement — c'est un best-effort.
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Wake Lock request failed:', err);
    }
  }
}

export async function releaseWakeLock(): Promise<void> {
  if (!wakeLock) return;
  try {
    await wakeLock.release();
  } catch {
    // idempotent
  }
  wakeLock = null;
}

export function isWakeLockActive(): boolean {
  return wakeLock !== null;
}
