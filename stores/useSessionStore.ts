import { create } from 'zustand';
import type { Phase, SessionConfig, IntervalGpsData } from '@/types/session';
import { CUSTOM_DEFAULT, isValidConfig } from '@/lib/presets';

const LS_KEY = 'fract:last-config';

interface SessionStore {
  // Config
  config: SessionConfig;
  hydrated: boolean;

  // Runtime (mis à jour par le controller)
  currentPhase: Phase;
  currentRep: number;
  currentSet: number;
  phaseDurationSeconds: number;
  remainingSeconds: number;
  totalElapsedSeconds: number;
  completedReps: number; // nombre de reps d'effort terminées (pour le recap)

  isRunning: boolean;
  isPaused: boolean;
  isFinished: boolean;

  // GPS
  lastEffortInterval: IntervalGpsData | null;
  gpsIntervals: IntervalGpsData[];
  gpsActive: boolean;

  // Config actions
  setConfig: (c: SessionConfig) => void;
  hydrateFromStorage: () => void;

  // Runtime actions (appelées par le controller)
  applyRuntime: (patch: Partial<Pick<SessionStore,
    | 'currentPhase'
    | 'currentRep'
    | 'currentSet'
    | 'phaseDurationSeconds'
    | 'remainingSeconds'
    | 'totalElapsedSeconds'
    | 'completedReps'
    | 'isRunning'
    | 'isPaused'
    | 'isFinished'
    | 'lastEffortInterval'
    | 'gpsIntervals'
    | 'gpsActive'
  >>) => void;
  resetRuntime: () => void;
}

const INITIAL_RUNTIME = {
  currentPhase: 'warmup' as Phase,
  currentRep: 1,
  currentSet: 1,
  phaseDurationSeconds: 0,
  remainingSeconds: 0,
  totalElapsedSeconds: 0,
  completedReps: 0,
  isRunning: false,
  isPaused: false,
  isFinished: false,
  lastEffortInterval: null,
  gpsIntervals: [],
  gpsActive: false,
};

export const useSessionStore = create<SessionStore>((set) => ({
  config: CUSTOM_DEFAULT,
  hydrated: false,
  ...INITIAL_RUNTIME,

  setConfig: (c) => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LS_KEY, JSON.stringify(c));
      } catch {
        // storage plein / mode privé — ignoré
      }
    }
    set({ config: c });
  },

  hydrateFromStorage: () => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        // Rejeter les payloads invalides (corruption, ancien schéma) au lieu
        // de crash downstream quand on lit config.repetitions etc.
        if (isValidConfig(parsed)) {
          set({ config: parsed, hydrated: true });
          return;
        }
      }
    } catch {
      // JSON.parse error — fallback sur default
    }
    set({ hydrated: true });
  },

  applyRuntime: (patch) => set(patch),
  resetRuntime: () => set({ ...INITIAL_RUNTIME }),
}));
