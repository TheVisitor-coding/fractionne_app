import type { SessionConfig } from '@/types/session';

export const PRESETS: readonly SessionConfig[] = [
  {
    name: '30/30 classique',
    warmupSeconds: 300,
    effortSeconds: 30,
    restSeconds: 30,
    repetitions: 10,
    cooldownSeconds: 300,
  },
  {
    name: '30/30 intensif',
    warmupSeconds: 300,
    effortSeconds: 30,
    restSeconds: 30,
    repetitions: 15,
    cooldownSeconds: 300,
  },
  {
    name: '1min / 1min',
    warmupSeconds: 300,
    effortSeconds: 60,
    restSeconds: 60,
    repetitions: 8,
    cooldownSeconds: 300,
  },
  {
    name: '200m rapide (~45s)',
    warmupSeconds: 600,
    effortSeconds: 45,
    restSeconds: 60,
    repetitions: 8,
    cooldownSeconds: 600,
  },
  {
    name: "400m (~1'30)",
    warmupSeconds: 600,
    effortSeconds: 90,
    restSeconds: 90,
    repetitions: 6,
    cooldownSeconds: 600,
  },
  {
    name: "1000m (~4'30)",
    warmupSeconds: 600,
    effortSeconds: 270,
    restSeconds: 120,
    repetitions: 4,
    cooldownSeconds: 600,
  },
  {
    name: 'Pyramide 30-60-90-60-30',
    warmupSeconds: 300,
    effortSeconds: 60,
    restSeconds: 60,
    repetitions: 5,
    cooldownSeconds: 300,
  },
] as const;

export const CUSTOM_DEFAULT: SessionConfig = {
  name: 'Personnalisé',
  warmupSeconds: 0,
  effortSeconds: 30,
  restSeconds: 30,
  repetitions: 10,
  cooldownSeconds: 0,
};

export function totalSeconds(c: SessionConfig): number {
  const sets = c.sets ?? 1;
  const setDuration = c.repetitions * (c.effortSeconds + c.restSeconds);
  const betweenSets = Math.max(0, sets - 1) * (c.restBetweenSetsSeconds ?? 0);
  return c.warmupSeconds + sets * setDuration + betweenSets + c.cooldownSeconds;
}

export function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m === 0) return `${s}s`;
  if (s === 0) return `${m} min`;
  return `${m} min ${s.toString().padStart(2, '0')}`;
}

export function formatInterval(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s === 0 ? `${m}min` : `${m}'${s.toString().padStart(2, '0')}`;
}

// --- Validation & persistance ------------------------------------------

/**
 * Type guard : un objet localStorage peut avoir n'importe quelle forme si
 * il provient d'une version antérieure ou s'il a été altéré. On valide
 * structurellement avant d'accepter.
 */
export function isValidConfig(value: unknown): value is SessionConfig {
  if (!value || typeof value !== 'object') return false;
  const o = value as Record<string, unknown>;
  const numberOk = (v: unknown, min = 0): v is number =>
    typeof v === 'number' && Number.isFinite(v) && v >= min;
  return (
    typeof o['name'] === 'string' &&
    numberOk(o['warmupSeconds']) &&
    numberOk(o['effortSeconds'], 1) &&
    numberOk(o['restSeconds']) &&
    numberOk(o['repetitions'], 1) &&
    numberOk(o['cooldownSeconds'])
  );
}

const CUSTOM_LS_KEY = 'fract:custom-config';

export function loadCustomConfig(): SessionConfig {
  if (typeof window === 'undefined') return CUSTOM_DEFAULT;
  try {
    const raw = window.localStorage.getItem(CUSTOM_LS_KEY);
    if (!raw) return CUSTOM_DEFAULT;
    const parsed: unknown = JSON.parse(raw);
    if (isValidConfig(parsed)) return parsed;
  } catch {
    // payload corrompu — fallback
  }
  return CUSTOM_DEFAULT;
}

export function saveCustomConfig(config: SessionConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_LS_KEY, JSON.stringify(config));
  } catch {
    // quota / mode privé — ignoré
  }
}
