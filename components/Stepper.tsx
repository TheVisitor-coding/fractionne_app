'use client';

interface Props {
  label: string;
  value: number;
  step?: number;
  min?: number;
  max?: number;
  formatter?: (v: number) => string;
  onChange: (v: number) => void;
}

export function Stepper({
  label,
  value,
  step = 1,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  formatter,
  onChange,
}: Props) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v));
  const display = formatter ? formatter(value) : value.toString();

  return (
    <div
      role="group"
      aria-label={label}
      className="flex items-center justify-between gap-4 border-b border-white/5 px-1 py-3 last:border-b-0"
    >
      <span className="font-display text-[11px] font-extrabold uppercase tracking-eyebrow text-ink-primary/65">
        {label}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(clamp(value - step))}
          disabled={value <= min}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/[0.03] font-mono text-xl font-bold leading-none text-ink-primary hover:bg-white/10 active:bg-white/15 disabled:opacity-25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-colors"
          aria-label={`Diminuer ${label}`}
        >
          −
        </button>
        <span
          className="min-w-[4.5rem] text-center font-mono text-xl font-bold tabular-nums text-ink-primary"
          aria-live="polite"
        >
          {display}
        </span>
        <button
          type="button"
          onClick={() => onChange(clamp(value + step))}
          disabled={value >= max}
          className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-white/[0.03] font-mono text-xl font-bold leading-none text-ink-primary hover:bg-white/10 active:bg-white/15 disabled:opacity-25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition-colors"
          aria-label={`Augmenter ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}
