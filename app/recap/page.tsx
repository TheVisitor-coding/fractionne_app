'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/stores/useSessionStore';
import { PHASE_COLORS, setThemeColor } from '@/lib/phaseColors';
import { formatInterval } from '@/lib/presets';
import { saveSession } from '@/lib/history';
import { NoiseOverlay } from '@/components/NoiseOverlay';
import { IntervalTable } from '@/components/IntervalTable';
import { StravaConnectButton } from '@/components/StravaConnectButton';
import type { SessionRecord } from '@/types/session';

function formatTotal(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function RecapPage() {
  const router = useRouter();
  const config = useSessionStore((s) => s.config);
  const totalElapsed = useSessionStore((s) => s.totalElapsedSeconds);
  const completedReps = useSessionStore((s) => s.completedReps);
  const gpsIntervals = useSessionStore((s) => s.gpsIntervals);

  const savedRef = useRef(false);

  useEffect(() => {
    setThemeColor(PHASE_COLORS.done);
    return () => setThemeColor('#0A0E1A');
  }, []);

  // Sauvegarder la session dans l'historique (une seule fois).
  useEffect(() => {
    if (savedRef.current || completedReps === 0) return;
    savedRef.current = true;
    const record: SessionRecord = {
      id: typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      date: new Date().toISOString(),
      config,
      totalElapsedSeconds: totalElapsed,
      completedReps,
      completed: completedReps >= config.repetitions,
      ...(gpsIntervals.length > 0 ? { gpsIntervals } : {}),
    };
    saveSession(record);
  }, [config, totalElapsed, completedReps]);

  const effortTotalSec = config.effortSeconds * completedReps;
  const restTotalSec = config.restSeconds * Math.max(0, completedReps - 1);

  const redoSame = () => router.push('/session');
  const newSession = () => router.push('/setup');

  return (
    <main
      className="relative flex min-h-dvh w-full flex-col items-center justify-between px-6 pt-[calc(env(safe-area-inset-top,2rem)+1rem)] pb-[calc(env(safe-area-inset-bottom,0.5rem)+1.5rem)] text-center text-ink-primary"
      style={{ backgroundColor: PHASE_COLORS.done }}
    >
      <NoiseOverlay />

      {/* Eyebrow "terminé" avec ticks en préfixe/suffixe, style instrument */}
      <div className="rise-in relative z-10 mt-6 flex items-center gap-3 font-display text-[11px] font-extrabold uppercase tracking-eyebrow text-ink-primary/75">
        <span aria-hidden className="h-[1px] w-6 bg-current opacity-60" />
        <span>Séance terminée</span>
        <span aria-hidden className="h-[1px] w-6 bg-current opacity-60" />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-3">
        <div
          className="scale-fade-in font-mono text-[22vw] font-bold leading-none tabular-nums tracking-[-0.03em] text-ink-primary sm:text-[108px]"
          style={{ animationDelay: '80ms' }}
        >
          {formatTotal(totalElapsed)}
        </div>
        <div
          className="rise-in font-display text-[11px] font-extrabold uppercase tracking-eyebrow text-ink-primary/70"
          style={{ animationDelay: '160ms' }}
        >
          temps&nbsp;total
        </div>

        {/* Stats bar style tableau de scores — 3 colonnes avec séparateurs */}
        <dl
          className="rise-in mt-8 grid w-full max-w-xs grid-cols-3 overflow-hidden rounded-xl border border-white/15 bg-black/10 backdrop-blur-[2px]"
          style={{ animationDelay: '240ms' }}
        >
          <Stat label="Reps" value={`${completedReps}/${config.repetitions}`} />
          <Stat label="Effort" value={formatTotal(effortTotalSec)} divided />
          <Stat label="Repos" value={formatTotal(restTotalSec)} divided />
        </dl>

        <div
          className="rise-in mt-4 font-mono text-xs font-bold tabular-nums text-ink-primary/65"
          style={{ animationDelay: '320ms' }}
        >
          {formatInterval(config.effortSeconds)} effort
          <span aria-hidden className="mx-2 text-ink-primary/35">
            ·
          </span>
          {formatInterval(config.restSeconds)} repos
        </div>

        {gpsIntervals.length > 0 && (
          <IntervalTable intervals={gpsIntervals} />
        )}

        {gpsIntervals.length > 0 && (
          <StravaConnectButton intervals={gpsIntervals} config={config} />
        )}
      </div>

      <div
        className="rise-in relative z-10 flex w-full max-w-md flex-col gap-3"
        style={{ animationDelay: '400ms' }}
      >
        <button
          type="button"
          onClick={redoSame}
          className="flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-ink-primary font-display text-lg font-black uppercase tracking-[0.22em] hover:brightness-105 active:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-[filter]"
          style={{ color: PHASE_COLORS.done }}
        >
          <span aria-hidden className="font-mono text-xl">
            ↺
          </span>
          Refaire la même
        </button>
        <button
          type="button"
          onClick={newSession}
          className="h-16 w-full rounded-2xl bg-black/20 font-display text-lg font-black uppercase tracking-[0.22em] text-ink-primary hover:bg-black/30 active:bg-black/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-colors"
        >
          Nouvelle séance
        </button>
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
  divided,
}: {
  label: string;
  value: string;
  divided?: boolean;
}) {
  return (
    <div
      className={[
        'flex flex-col items-center gap-1 px-2 py-3',
        divided ? 'border-l border-white/15' : '',
      ].join(' ')}
    >
      <dt className="font-display text-[9px] font-extrabold uppercase tracking-eyebrow text-ink-primary/65">
        {label}
      </dt>
      <dd className="font-mono text-base font-bold tabular-nums text-ink-primary">
        {value}
      </dd>
    </div>
  );
}
