import type { SessionRecord } from '@/types/session';
import { isValidConfig } from '@/lib/presets';

const LS_KEY = 'fract:history';
const MAX_RECORDS = 50;

function isValidRecord(value: unknown): value is SessionRecord {
  if (!value || typeof value !== 'object') return false;
  const o = value as Record<string, unknown>;
  return (
    typeof o['id'] === 'string' &&
    typeof o['date'] === 'string' &&
    typeof o['totalElapsedSeconds'] === 'number' &&
    typeof o['completedReps'] === 'number' &&
    typeof o['completed'] === 'boolean' &&
    isValidConfig(o['config'])
  );
}

export function loadHistory(): SessionRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRecord);
  } catch {
    return [];
  }
}

export function saveSession(record: SessionRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const history = loadHistory();
    history.unshift(record);
    if (history.length > MAX_RECORDS) history.length = MAX_RECORDS;
    window.localStorage.setItem(LS_KEY, JSON.stringify(history));
  } catch {
    // quota / mode privé — ignoré
  }
}

export function clearHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LS_KEY);
  } catch {
    // ignoré
  }
}
