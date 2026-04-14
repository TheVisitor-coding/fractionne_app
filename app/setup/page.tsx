'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CUSTOM_DEFAULT,
  PRESETS,
  formatDuration,
  loadCustomConfig,
  saveCustomConfig,
  totalSeconds,
} from '@/lib/presets';
import type { SessionConfig } from '@/types/session';
import { useSessionStore } from '@/stores/useSessionStore';
import { PresetCard } from '@/components/PresetCard';
import { CustomPanel } from '@/components/CustomPanel';
import { NoiseOverlay } from '@/components/NoiseOverlay';
import { setThemeColor } from '@/lib/phaseColors';
import { vibrate, VIBRATION_DURATIONS } from '@/lib/feedback';
import { requestNotificationPermission } from '@/lib/notifications';
import { requestGpsPermission } from '@/lib/gps';

const CUSTOM_KEY = '__custom__';

export default function SetupPage() {
  const router = useRouter();
  const hydrated = useSessionStore((s) => s.hydrated);
  const storedConfig = useSessionStore((s) => s.config);
  const setConfig = useSessionStore((s) => s.setConfig);
  const hydrateFromStorage = useSessionStore((s) => s.hydrateFromStorage);

  const [selectedKey, setSelectedKey] = useState<string>(PRESETS[0]?.name ?? CUSTOM_KEY);
  const [customConfig, setCustomConfig] = useState<SessionConfig>(CUSTOM_DEFAULT);
  const [customOpen, setCustomOpen] = useState(false);

  useEffect(() => {
    hydrateFromStorage();
    setThemeColor('#0A0E1A');
    setCustomConfig(loadCustomConfig());
  }, [hydrateFromStorage]);

  useEffect(() => {
    if (!hydrated) return;
    const match = PRESETS.find((p) => p.name === storedConfig.name);
    if (match) {
      setSelectedKey(match.name);
    } else {
      setSelectedKey(CUSTOM_KEY);
      setCustomConfig(storedConfig);
      setCustomOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveCustomConfig(customConfig);
  }, [customConfig, hydrated]);

  const activeConfig: SessionConfig = useMemo(() => {
    if (selectedKey === CUSTOM_KEY) return customConfig;
    return PRESETS.find((p) => p.name === selectedKey) ?? customConfig;
  }, [selectedKey, customConfig]);

  const totalLabel = formatDuration(totalSeconds(activeConfig));

  const handleLaunch = () => {
    vibrate(VIBRATION_DURATIONS.tap);
    // Fire-and-forget : le navigateur mémorise la réponse, pas de re-prompt.
    void requestNotificationPermission();
    void requestGpsPermission();
    setConfig(activeConfig);
    router.push('/session');
  };

  const handleCustomToggle = () => {
    setSelectedKey(CUSTOM_KEY);
    setCustomOpen((v) => !v || selectedKey !== CUSTOM_KEY);
  };

  if (!hydrated) {
    return <main className="min-h-dvh min-h-screen bg-surface-ink" aria-hidden />;
  }

  return (
    <main className="relative mx-auto flex min-h-dvh min-h-screen w-full max-w-md flex-col px-4 pb-44 pt-[calc(env(safe-area-inset-top,1rem)+1.5rem)]">
      <NoiseOverlay vignette={false} />

      {/* Wordmark éditorial : eyebrow + F-R-A-C-T compressé. */}
      <header className="relative z-10 mb-9">
        <div className="flex items-baseline justify-between">
          <div className="font-display text-[10px] font-extrabold uppercase tracking-eyebrow text-ink-primary/45">
            Métronome de course
          </div>
          <button
            type="button"
            onClick={() => router.push('/history')}
            className="font-display text-[10px] font-bold uppercase tracking-eyebrow text-ink-primary/35 hover:text-ink-primary/60 motion-safe:transition-colors"
          >
            Historique
          </button>
        </div>
        <h1 className="mt-2 font-display text-[56px] font-black leading-[0.88] tracking-[-0.045em] text-ink-primary">
          Fract
          <span className="text-phase-effort">.</span>
        </h1>
      </header>

      <div className="relative z-10 flex flex-col gap-3">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="font-display text-[10px] font-extrabold uppercase tracking-eyebrow text-ink-primary/45">
            Séances
          </h2>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-ink-primary/30">
            {PRESETS.length.toString().padStart(2, '0')}&nbsp;presets
          </span>
        </div>

        {PRESETS.map((preset) => (
          <PresetCard
            key={preset.name}
            config={preset}
            selected={selectedKey === preset.name}
            onSelect={() => setSelectedKey(preset.name)}
          />
        ))}

        <button
          type="button"
          onClick={handleCustomToggle}
          aria-pressed={selectedKey === CUSTOM_KEY}
          aria-expanded={customOpen}
          className={[
            'relative flex w-full items-center justify-between rounded-2xl border px-5 py-4 text-left',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
            'motion-safe:transition-colors',
            selectedKey === CUSTOM_KEY
              ? 'border-ink-primary/40 bg-ink-primary/[0.08]'
              : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]',
          ].join(' ')}
        >
          <div>
            <div className="flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-eyebrow text-ink-primary/55">
              <span className="inline-block h-[1px] w-4 bg-current opacity-60" aria-hidden />
              Personnalisé
            </div>
            <div className="mt-1.5 font-display text-base font-semibold tracking-tight text-ink-primary">
              Configurer tes propres durées
            </div>
          </div>
          <span
            aria-hidden
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/[0.03] font-mono text-xl font-bold leading-none text-ink-primary"
          >
            {customOpen ? '−' : '+'}
          </span>
        </button>

        {selectedKey === CUSTOM_KEY && customOpen && (
          <CustomPanel config={customConfig} onChange={setCustomConfig} />
        )}
      </div>

      {/* Footer fixe — durée estimée + CTA "PARTIR". */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-surface-ink/92 backdrop-blur-md"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0.5rem)' }}
      >
        <div className="mx-auto flex w-full max-w-md flex-col gap-3 px-5 pb-4 pt-3">
          <div className="flex items-baseline justify-between">
            <span className="font-display text-[10px] font-extrabold uppercase tracking-eyebrow text-ink-primary/50">
              Durée estimée
            </span>
            <span className="font-mono text-base font-bold tabular-nums text-ink-primary">
              {totalLabel}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLaunch}
            className="flex h-16 w-full items-center justify-center gap-4 rounded-2xl bg-phase-effort font-display text-lg font-black uppercase tracking-[0.24em] text-[#062a10] shadow-[0_10px_30px_-10px_rgba(34,197,94,0.6)] hover:brightness-110 active:scale-[0.995] active:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-[filter,transform]"
          >
            <span>Partir</span>
            <span aria-hidden className="font-mono text-xl">
              →
            </span>
          </button>
        </div>
      </div>
    </main>
  );
}
