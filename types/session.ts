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

export interface SessionRuntime {
  currentPhase: Phase;
  currentRep: number;
  currentSet: number;
  elapsedPhaseTime: number;
  totalElapsedTime: number;
  isRunning: boolean;
  isPaused: boolean;
}
