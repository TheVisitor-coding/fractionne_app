'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { PhaseState } from '@/lib/timer';
import { computeNextPhase, initialPhaseState, phaseDuration } from '@/lib/timer';
import { PHASE_COLORS, setThemeColor } from '@/lib/phaseColors';
import { vibrate, VIBRATION_PATTERNS, stopVibration } from '@/lib/feedback';
import { acquireWakeLock, releaseWakeLock } from '@/lib/wakeLock';
import { showPhaseNotification, closeSessionNotification } from '@/lib/notifications';
import { useSessionStore } from '@/stores/useSessionStore';
import { useGpsTracker } from '@/hooks/useGpsTracker';
// resetRuntime volontairement non utilisé ici : le runtime doit survivre à
// l'unmount de /session (le recap en a besoin). Toute remise à zéro est
// faite par start() à la session suivante.
import type { SessionConfig } from '@/types/session';

const TICK_MS = 250;

interface ControllerRef {
  sessionStartMs: number;
  phaseStartMs: number;
  phaseEndMs: number;
  pausedAt: number | null;
  phaseState: PhaseState;
  phaseDurationSec: number;
  completedReps: number;
  countdownFired: Set<number>; // 3,2,1 — vibrations déjà émises pour la phase courante
  intervalId: ReturnType<typeof setInterval> | null;
}

function createRef(): ControllerRef {
  return {
    sessionStartMs: 0,
    phaseStartMs: 0,
    phaseEndMs: 0,
    pausedAt: null,
    phaseState: { phase: 'warmup', rep: 1, set: 1 },
    phaseDurationSec: 0,
    completedReps: 0,
    countdownFired: new Set<number>(),
    intervalId: null,
  };
}

export function useSessionController(config: SessionConfig) {
  const ref = useRef<ControllerRef>(createRef());
  const applyRuntime = useSessionStore((s) => s.applyRuntime);
  const gps = useGpsTracker();
  const gpsRef = useRef(gps);
  gpsRef.current = gps;

  // --- Helpers internes --------------------------------------------------

  const startPhase = useCallback(
    (next: PhaseState) => {
      const r = ref.current;
      const duration = phaseDuration(next.phase, config);
      const now = Date.now();
      r.phaseState = next;
      r.phaseDurationSec = duration;
      r.phaseStartMs = now;
      r.phaseEndMs = now + duration * 1000;
      r.countdownFired = new Set();

      setThemeColor(PHASE_COLORS[next.phase]);

      applyRuntime({
        currentPhase: next.phase,
        currentRep: next.rep,
        currentSet: next.set,
        phaseDurationSeconds: duration,
        remainingSeconds: duration,
      });
    },
    [config, applyRuntime],
  );

  const finishSession = useCallback(() => {
    const r = ref.current;
    if (r.intervalId) {
      clearInterval(r.intervalId);
      r.intervalId = null;
    }
    const allIntervals = gpsRef.current.stopTracking();
    vibrate(VIBRATION_PATTERNS.sessionEnd);
    showPhaseNotification('done', 0, r.completedReps, config.repetitions);
    setThemeColor(PHASE_COLORS.done);
    applyRuntime({
      currentPhase: 'done',
      remainingSeconds: 0,
      phaseDurationSeconds: 0,
      isRunning: false,
      isPaused: false,
      isFinished: true,
      completedReps: r.completedReps,
      gpsIntervals: allIntervals,
    });
    void releaseWakeLock();
  }, [applyRuntime]);

  const transition = useCallback(() => {
    const r = ref.current;

    // Marquer l'intervalle GPS de la phase qui vient de se terminer
    const intervalData = gpsRef.current.markInterval(r.phaseState.phase, r.phaseState.rep, r.phaseState.set);

    // Compter la rep d'effort qui vient de se terminer
    if (r.phaseState.phase === 'effort') {
      r.completedReps += 1;
      applyRuntime({
        completedReps: r.completedReps,
        ...(intervalData ? { lastEffortInterval: intervalData } : {}),
      });
    }

    const next = computeNextPhase(r.phaseState, config);

    if (next.phase === 'done') {
      finishSession();
      return;
    }

    // Feedback de transition (vibration Android uniquement, fail silencieux
    // sur iOS). Pas de son : retiré volontairement.
    vibrate(VIBRATION_PATTERNS.phaseTransition);

    // Notification sur écran de verrouillage — remplace la précédente (tag fixe).
    showPhaseNotification(next.phase, phaseDuration(next.phase, config), next.rep, config.repetitions);

    startPhase(next);
  }, [config, applyRuntime, finishSession, startPhase]);

  const tick = useCallback(() => {
    const r = ref.current;
    const now = Date.now();
    const totalElapsed = Math.floor((now - r.sessionStartMs) / 1000);

    // En pause : le countdown est figé, mais le temps total continue (spec).
    if (r.pausedAt !== null) {
      applyRuntime({ totalElapsedSeconds: totalElapsed });
      return;
    }

    const remainingMs = r.phaseEndMs - now;
    const remaining = Math.max(0, Math.ceil(remainingMs / 1000));

    // Bips 3-2-1 (une seule fois chacun, juste avant la transition)
    if (remaining > 0 && remaining <= 3 && !r.countdownFired.has(remaining)) {
      r.countdownFired.add(remaining);
      vibrate(VIBRATION_PATTERNS.countdownTick);
    }

    applyRuntime({
      remainingSeconds: remaining,
      totalElapsedSeconds: totalElapsed,
    });

    if (remainingMs <= 0) {
      transition();
    }
  }, [applyRuntime, transition]);

  // --- API publique ------------------------------------------------------

  const start = useCallback(() => {
    const r = ref.current;
    const now = Date.now();
    r.sessionStartMs = now;
    r.pausedAt = null;
    r.completedReps = 0;

    void acquireWakeLock();

    const initial = initialPhaseState(config);
    startPhase(initial);

    applyRuntime({
      isRunning: true,
      isPaused: false,
      isFinished: false,
      totalElapsedSeconds: 0,
      completedReps: 0,
    });

    if (r.intervalId) clearInterval(r.intervalId);
    r.intervalId = setInterval(tick, TICK_MS);
  }, [config, applyRuntime, startPhase, tick]);

  const togglePause = useCallback(() => {
    const r = ref.current;
    if (r.pausedAt === null) {
      r.pausedAt = Date.now();
      stopVibration();
      applyRuntime({ isPaused: true });
    } else {
      // Reprendre : décaler phaseEndMs de la durée de pause pour préserver
      // le temps restant dans la phase courante.
      const now = Date.now();
      const pauseDuration = now - r.pausedAt;
      r.phaseEndMs += pauseDuration;
      r.phaseStartMs += pauseDuration;
      r.pausedAt = null;
      applyRuntime({ isPaused: false });
    }
  }, [applyRuntime]);

  const stop = useCallback(() => {
    const r = ref.current;
    if (r.intervalId) {
      clearInterval(r.intervalId);
      r.intervalId = null;
    }
    const allIntervals = gpsRef.current.stopTracking();
    r.pausedAt = null;
    stopVibration();
    closeSessionNotification();
    void releaseWakeLock();
    // Signaler l'arrêt au UI sans écraser les données du récap (completedReps,
    // totalElapsed) — le prochain start() réinitialisera proprement.
    applyRuntime({ isRunning: false, isPaused: false, gpsIntervals: allIntervals });
  }, [applyRuntime]);

  // --- Effets ------------------------------------------------------------

  // Réacquérir le wake lock quand l'onglet redevient visible pendant une
  // session active (CRITIQUE sur Android — l'OS le révoque en background).
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState !== 'visible') return;
      const state = useSessionStore.getState();
      if (state.isRunning && !state.isFinished) {
        void acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Cleanup au démontage : éviter les timers orphelins si l'utilisateur
  // ferme l'onglet en cours de session.
  useEffect(() => {
    return () => {
      const r = ref.current;
      if (r.intervalId) {
        clearInterval(r.intervalId);
        r.intervalId = null;
      }
      void releaseWakeLock();
      stopVibration();
      closeSessionNotification();
    };
  }, []);

  const startGps = useCallback(() => gpsRef.current.startTracking(), []);

  return { start, togglePause, stop, startGps };
}
