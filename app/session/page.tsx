'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/stores/useSessionStore';
import { useSessionController } from '@/hooks/useSessionController';
import { PHASE_COLORS } from '@/lib/phaseColors';
import { TimerDisplay } from '@/components/TimerDisplay';
import { PhaseIndicator } from '@/components/PhaseIndicator';
import { RadialProgress } from '@/components/RadialProgress';
import { NoiseOverlay } from '@/components/NoiseOverlay';
import { ConfirmModal } from '@/components/ConfirmModal';
import { CountdownOverlay } from '@/components/CountdownOverlay';
import { PaceDisplay } from '@/components/PaceDisplay';
import { acquireWakeLock } from '@/lib/wakeLock';
import { vibrate, VIBRATION_DURATIONS } from '@/lib/feedback';

export default function SessionPage() {
  const router = useRouter();
  const config = useSessionStore((s) => s.config);
  const currentPhase = useSessionStore((s) => s.currentPhase);
  const currentRep = useSessionStore((s) => s.currentRep);
  const completedReps = useSessionStore((s) => s.completedReps);
  const remaining = useSessionStore((s) => s.remainingSeconds);
  const phaseDurationSec = useSessionStore((s) => s.phaseDurationSeconds);
  const totalElapsed = useSessionStore((s) => s.totalElapsedSeconds);
  const isPaused = useSessionStore((s) => s.isPaused);
  const isFinished = useSessionStore((s) => s.isFinished);

  const { start, togglePause, stop, startGps } = useSessionController(config);
  const lastEffortInterval = useSessionStore((s) => s.lastEffortInterval);

  const [counting, setCounting] = useState(true);
  const [confirmStopOpen, setConfirmStopOpen] = useState(false);

  // Acquire wake lock on mount (covers countdown + session)
  useEffect(() => {
    void acquireWakeLock();
    return () => stop();
  }, [stop]);

  // Start GPS pendant le countdown (3s d'avance pour acquérir un fix).
  // Effet séparé pour ne pas re-trigger le cleanup stop().
  useEffect(() => {
    void startGps();
  }, [startGps]);

  const handleCountdownComplete = useCallback(() => {
    setCounting(false);
    start();
  }, [start]);

  useEffect(() => {
    if (isFinished) {
      const id = setTimeout(() => router.push('/recap'), 1200);
      return () => clearTimeout(id);
    }
  }, [isFinished, router]);

  if (counting) {
    return <CountdownOverlay onComplete={handleCountdownComplete} />;
  }

  const bg = PHASE_COLORS[currentPhase];
  const remainingFraction = phaseDurationSec > 0 ? remaining / phaseDurationSec : 0;
  const pulsing = remaining > 0 && remaining <= 3 && !isPaused;
  const showRepCounter = currentPhase === 'effort' || currentPhase === 'rest';

  const handlePauseTap = () => {
    vibrate(VIBRATION_DURATIONS.tap);
    togglePause();
  };

  const handleStopConfirm = () => {
    setConfirmStopOpen(false);
    vibrate(VIBRATION_DURATIONS.tap);
    stop();
    router.push('/setup');
  };

  return (
    <main
      className="no-select relative flex h-[100dvh] w-full flex-col overflow-hidden text-ink-primary motion-safe:transition-colors motion-safe:duration-300"
      style={{ backgroundColor: bg, minHeight: '100svh' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <NoiseOverlay />

      {isPaused && (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/55"
          role="status"
          aria-live="polite"
        >
          <div className="font-display text-4xl font-black uppercase tracking-[0.3em] text-ink-primary sm:text-5xl">
            En pause
          </div>
        </div>
      )}

      <span className="sr-only" aria-live="assertive">
        {pulsing ? remaining : ''}
      </span>

      {/* Header compact — meta session */}
      <header className="relative z-10 flex shrink-0 items-center justify-between px-5 pt-[calc(env(safe-area-inset-top,0.75rem)+0.5rem)] pb-1 text-[11px] font-semibold uppercase tracking-eyebrow text-ink-primary/70">
        <span className="font-mono tabular-nums">{formatTotal(totalElapsed)}</span>
        <span aria-hidden>·</span>
        <span translate="no">FRACT</span>
      </header>

      {/* Section centrale — le cadran occupe tout l'espace flex disponible.
          `min-h-0` est critique : sans lui le flex child ne peut pas shrink
          en dessous de sa taille intrinsèque (aspect-square du cadran).
          Toute la zone est un tap target pour toggle pause (F6). */}
      <section
        className="relative z-10 flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center px-4 text-center"
        onClick={isFinished ? undefined : handlePauseTap}
        role="button"
        tabIndex={isFinished ? -1 : 0}
        aria-label={isPaused ? 'Reprendre la séance' : 'Mettre la séance en pause'}
      >
        <RadialProgress remainingFraction={remainingFraction}>
          <PhaseIndicator phase={currentPhase} />
          <TimerDisplay seconds={remaining} pulsing={pulsing} />
          {showRepCounter && (
            <div
              className="font-mono text-sm font-bold tabular-nums tracking-[0.12em] text-ink-primary/75"
              aria-label={`${completedReps} sur ${config.repetitions} répétitions effectuées`}
            >
              {pad2(Math.max(currentRep, completedReps))}
              <span aria-hidden className="mx-1.5 text-ink-primary/40">/</span>
              {pad2(config.repetitions)}
            </div>
          )}
          {currentPhase === 'rest' && (
            <PaceDisplay interval={lastEffortInterval} />
          )}
        </RadialProgress>
        {isPaused && (
          <div className="mt-4 font-display text-xs font-bold uppercase tracking-eyebrow text-ink-primary/50">
            Tapez pour reprendre
          </div>
        )}
      </section>

      {/* Footer — Pause + Stop côte à côte pour économiser la hauteur.
          Tout tient sur une ligne au lieu de deux, ce qui garantit que le
          footer reste visible même sur les petits viewports. */}
      <footer className="relative z-10 flex shrink-0 items-center gap-3 px-5 pb-[calc(env(safe-area-inset-bottom,0.5rem)+0.75rem)] pt-2">
        <button
          type="button"
          onClick={handlePauseTap}
          disabled={isFinished}
          className="h-16 flex-1 rounded-2xl bg-black/25 font-display text-xl font-black uppercase tracking-[0.22em] text-ink-primary hover:bg-black/35 active:bg-black/40 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-colors"
          aria-label={isPaused ? 'Reprendre la séance' : 'Mettre la séance en pause'}
        >
          {isPaused ? 'Reprendre' : 'Pause'}
        </button>
        <button
          type="button"
          onClick={() => setConfirmStopOpen(true)}
          className="h-16 w-20 shrink-0 rounded-2xl bg-black/20 font-display text-xs font-bold uppercase tracking-[0.18em] text-ink-primary/80 hover:bg-black/30 active:bg-black/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-colors"
          aria-label="Arrêter la séance"
        >
          Stop
        </button>
      </footer>

      <ConfirmModal
        open={confirmStopOpen}
        title="Arrêter la séance ?"
        message="La progression en cours sera perdue."
        confirmLabel="Arrêter"
        cancelLabel="Continuer"
        onConfirm={handleStopConfirm}
        onCancel={() => setConfirmStopOpen(false)}
      />
    </main>
  );
}

function formatTotal(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}
