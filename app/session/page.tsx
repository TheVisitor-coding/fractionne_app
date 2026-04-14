'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/stores/useSessionStore';
import { useSessionController } from '@/hooks/useSessionController';
import { PHASE_COLORS } from '@/lib/phaseColors';
import { TimerDisplay } from '@/components/TimerDisplay';
import { PhaseIndicator } from '@/components/PhaseIndicator';
import { RadialProgress } from '@/components/RadialProgress';
import { NoiseOverlay } from '@/components/NoiseOverlay';
import { ConfirmModal } from '@/components/ConfirmModal';
import { vibrate } from '@/lib/feedback';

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

  const { start, togglePause, stop } = useSessionController(config);

  const [confirmStopOpen, setConfirmStopOpen] = useState(false);

  useEffect(() => {
    start();
    return () => stop();
  }, [start, stop]);

  useEffect(() => {
    if (isFinished) {
      const id = setTimeout(() => router.push('/recap'), 1200);
      return () => clearTimeout(id);
    }
  }, [isFinished, router]);

  const bg = PHASE_COLORS[currentPhase];
  const remainingFraction = phaseDurationSec > 0 ? remaining / phaseDurationSec : 0;
  const pulsing = remaining > 0 && remaining <= 3 && !isPaused;
  const showRepCounter = currentPhase === 'effort' || currentPhase === 'rest';

  const handlePauseTap = () => {
    vibrate(12);
    togglePause();
  };

  const handleStopConfirm = () => {
    setConfirmStopOpen(false);
    vibrate(12);
    stop();
    router.push('/setup');
  };

  return (
    <main
      className="no-select relative flex h-dvh min-h-screen w-full flex-col overflow-hidden text-ink-primary motion-safe:transition-colors motion-safe:duration-300"
      style={{ backgroundColor: bg }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <NoiseOverlay />

      {/* Overlay d'assombrissement en pause — signal clair en plein soleil.
          `role="status"` annonce l'état au screen reader. */}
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

      {/* Annonce sr-only pour le countdown 3-2-1 (assertive = interrompt) */}
      <span className="sr-only" aria-live="assertive">
        {pulsing ? remaining : ''}
      </span>

      {/* Chrome supérieur : meta session discrète */}
      <header className="relative z-10 flex items-center justify-between px-6 pt-[calc(env(safe-area-inset-top,1rem)+0.75rem)] pb-2 text-[11px] font-semibold uppercase tracking-eyebrow text-ink-primary/70">
        <span className="font-mono tabular-nums">{formatTotal(totalElapsed)}</span>
        <span aria-hidden>·</span>
        <span translate="no">FRACT</span>
      </header>

      {/* Cadran central — chronographe. */}
      <section className="relative z-10 flex flex-1 flex-col items-center justify-center gap-6 px-5 text-center">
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
        </RadialProgress>
      </section>

      {/* Zone basse : Pause massive + Stop discret. */}
      <footer className="relative z-10 flex flex-col gap-3 px-5 pb-[calc(env(safe-area-inset-bottom,0.5rem)+1rem)] pt-2">
        <button
          type="button"
          onClick={handlePauseTap}
          disabled={isFinished}
          className="h-20 w-full rounded-2xl bg-black/25 font-display text-2xl font-black uppercase tracking-[0.28em] text-ink-primary hover:bg-black/35 active:bg-black/40 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-colors"
          aria-label={isPaused ? 'Reprendre la séance' : 'Mettre la séance en pause'}
        >
          {isPaused ? 'Reprendre' : 'Pause'}
        </button>
        <button
          type="button"
          onClick={() => setConfirmStopOpen(true)}
          className="ml-auto h-11 w-24 rounded-xl bg-black/20 font-display text-xs font-bold uppercase tracking-[0.22em] text-ink-primary/90 hover:bg-black/30 active:bg-black/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-colors"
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
