'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { loadHistory, clearHistory } from '@/lib/history';
import { formatInterval } from '@/lib/presets';
import { useSessionStore } from '@/stores/useSessionStore';
import { setThemeColor } from '@/lib/phaseColors';
import { NoiseOverlay } from '@/components/NoiseOverlay';
import type { SessionRecord } from '@/types/session';

function formatTotal(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function HistoryPage() {
  const router = useRouter();
  const setConfig = useSessionStore((s) => s.setConfig);
  const [records, setRecords] = useState<SessionRecord[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setThemeColor('#0A0E1A');
    setRecords(loadHistory());
  }, []);

  const handleRelaunch = (record: SessionRecord) => {
    setConfig(record.config);
    router.push('/session');
  };

  const handleClear = () => {
    clearHistory();
    setRecords([]);
  };

  return (
    <main className="relative mx-auto flex min-h-dvh min-h-screen w-full max-w-md flex-col px-4 pb-8 pt-[calc(env(safe-area-inset-top,1rem)+1.5rem)]">
      <NoiseOverlay vignette={false} />

      {/* Header */}
      <header className="relative z-10 mb-6 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.push('/setup')}
          className="flex items-center gap-2 font-display text-sm font-bold text-ink-primary/60 hover:text-ink-primary motion-safe:transition-colors"
        >
          <span aria-hidden className="font-mono text-lg">←</span>
          Retour
        </button>
        {records.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="font-display text-[10px] font-bold uppercase tracking-eyebrow text-ink-primary/30 hover:text-red-400 motion-safe:transition-colors"
          >
            Tout effacer
          </button>
        )}
      </header>

      <div className="relative z-10 mb-6">
        <h1 className="font-display text-3xl font-black tracking-tight text-ink-primary">
          Historique
        </h1>
        <p className="mt-1 font-display text-[10px] font-extrabold uppercase tracking-eyebrow text-ink-primary/40">
          {records.length === 0
            ? 'Aucune séance'
            : `${records.length} séance${records.length > 1 ? 's' : ''}`}
        </p>
      </div>

      {records.length === 0 ? (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="font-display text-base font-semibold text-ink-primary/40">
            Aucune séance enregistrée
          </p>
          <button
            type="button"
            onClick={() => router.push('/setup')}
            className="rounded-xl border border-white/10 bg-white/[0.04] px-6 py-3 font-display text-sm font-bold text-ink-primary/70 hover:bg-white/[0.08] motion-safe:transition-colors"
          >
            Lancer une séance
          </button>
        </div>
      ) : (
        <div className="relative z-10 flex flex-col gap-3">
          {records.map((record, i) => {
            const expanded = expandedId === record.id;
            return (
              <div
                key={record.id}
                className="rise-in overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : record.id)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-display text-base font-semibold tracking-tight text-ink-primary">
                        {record.config.name}
                      </span>
                      {record.completed && (
                        <span className="shrink-0 text-phase-effort" aria-label="Séance complète">
                          ✓
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-3 font-mono text-xs font-bold text-ink-primary/50">
                      <span>{formatDate(record.date)}</span>
                      <span aria-hidden className="text-ink-primary/20">·</span>
                      <span>{formatTotal(record.totalElapsedSeconds)}</span>
                      <span aria-hidden className="text-ink-primary/20">·</span>
                      <span>{record.completedReps}/{record.config.repetitions}</span>
                    </div>
                  </div>
                  <span
                    aria-hidden
                    className={[
                      'ml-3 shrink-0 font-mono text-sm text-ink-primary/30 motion-safe:transition-transform',
                      expanded ? 'rotate-90' : '',
                    ].join(' ')}
                  >
                    ›
                  </span>
                </button>

                {expanded && (
                  <div className="border-t border-white/[0.06] px-5 pb-4 pt-3">
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-2 font-mono text-xs">
                      <Detail label="Échauffement" value={formatInterval(record.config.warmupSeconds)} />
                      <Detail label="Effort" value={formatInterval(record.config.effortSeconds)} />
                      <Detail label="Repos" value={formatInterval(record.config.restSeconds)} />
                      <Detail label="Retour au calme" value={formatInterval(record.config.cooldownSeconds)} />
                      <Detail label="Répétitions" value={`${record.config.repetitions}`} />
                      <Detail label="Temps total" value={formatTotal(record.totalElapsedSeconds)} />
                    </dl>
                    <button
                      type="button"
                      onClick={() => handleRelaunch(record)}
                      className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-phase-effort/15 font-display text-sm font-bold text-phase-effort hover:bg-phase-effort/25 motion-safe:transition-colors"
                    >
                      <span aria-hidden className="font-mono">↺</span>
                      Relancer cette séance
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="font-display text-[9px] font-extrabold uppercase tracking-eyebrow text-ink-primary/40">
        {label}
      </dt>
      <dd className="font-bold tabular-nums text-ink-primary/70">{value}</dd>
    </div>
  );
}
