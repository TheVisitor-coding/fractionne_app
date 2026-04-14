export type Phase = 'warmup' | 'effort' | 'rest' | 'cooldown' | 'done';

export interface SessionConfig {
  name: string;
  warmupSeconds: number;
  effortSeconds: number;
  restSeconds: number;
  repetitions: number;
  cooldownSeconds: number;
  sets?: number;
  restBetweenSetsSeconds?: number;
}

export interface SessionRecord {
  id: string;
  date: string; // ISO 8601
  config: SessionConfig;
  totalElapsedSeconds: number;
  completedReps: number;
  completed: boolean; // completedReps === config.repetitions
}

export interface SessionRuntime {
  currentPhase: Phase;
  currentRep: number;
  currentSet: number;
  elapsedPhaseTime: number;
  totalElapsedTime: number;
  isRunning: boolean;
  isPaused: boolean;
}
