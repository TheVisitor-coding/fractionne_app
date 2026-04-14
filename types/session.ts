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

export interface GpsPoint {
  lat: number;
  lng: number;
  altitude: number | null;
  timestamp: number;
  accuracy: number;
}

export interface IntervalGpsData {
  phase: Phase;
  rep: number;
  set: number;
  points: GpsPoint[];
  distanceMeters: number;
  durationSeconds: number;
  paceMinPerKm: number | null; // null si distance < 10m
}

export interface SessionRecord {
  id: string;
  date: string; // ISO 8601
  config: SessionConfig;
  totalElapsedSeconds: number;
  completedReps: number;
  completed: boolean; // completedReps === config.repetitions
  gpsIntervals?: IntervalGpsData[];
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
