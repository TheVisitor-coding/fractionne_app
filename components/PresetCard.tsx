'use client';

import type { SessionConfig } from '@/types/session';
import { formatDuration, formatInterval, totalSeconds } from '@/lib/presets';

interface Props {
  config: SessionConfig;
  selected: boolean;
  onSelect: () => void;
}

export function PresetCard({ config, selected, onSelect }: Props) {
  const summary = `${config.repetitions} × ${formatInterval(config.effortSeconds)} / ${formatInterval(
    config.restSeconds,
  )}`;
  const total = `~${formatDuration(totalSeconds(config))}`;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={[
        'group relative w-full overflow-hidden rounded-2xl border text-left',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
        'active:scale-[0.995] motion-safe:transition-[padding,background-color,border-color,transform] motion-safe:duration-200',
        selected
          ? 'border-ink-primary/40 bg-ink-primary/[0.08] px-6 py-6'
          : 'border-white/10 bg-white/[0.02] px-5 py-4 hover:border-white/20 hover:bg-white/[0.05]',
      ].join(' ')}
    >
      {/* Eyebrow — tag typographique plutôt que paragraphe */}
      <div
        className={[
          'flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-eyebrow',
          selected ? 'text-ink-primary/90' : 'text-ink-primary/50',
        ].join(' ')}
      >
        <span className="inline-block h-[1px] w-4 bg-current opacity-60" aria-hidden />
        {config.name}
      </div>

      <div className="mt-2 flex items-end justify-between gap-2">
        <div
          className={[
            'min-w-0 truncate font-mono font-bold tabular-nums tracking-tight',
            selected ? 'text-2xl leading-none text-ink-primary' : 'text-xl leading-none text-ink-primary',
          ].join(' ')}
        >
          {summary}
        </div>
        <div className="shrink-0 font-mono text-xs font-bold tabular-nums text-ink-primary/55">
          {total}
        </div>
      </div>

      {/* Tick visuel indiquant la sélection, dans le prolongement du thème
          "instrument". Fade motion-safe pour un feedback discret. */}
      <div
        aria-hidden
        className={[
          'absolute right-4 top-1/2 -translate-y-1/2 font-mono text-lg',
          selected ? 'opacity-100' : 'opacity-0',
          'motion-safe:transition-opacity motion-safe:duration-150',
        ].join(' ')}
      >
        ›
      </div>
    </button>
  );
}
