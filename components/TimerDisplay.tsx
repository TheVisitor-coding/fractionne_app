'use client';

interface Props {
  seconds: number;
  pulsing?: boolean; // 3-2-1 countdown visual
}

function format(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export function TimerDisplay({ seconds, pulsing = false }: Props) {
  return (
    <div
      className={[
        'font-mono font-bold tabular-nums tracking-[-0.02em] text-ink-primary',
        // clamp : plancher 64px pour iPhone SE (375×667 — 56px de padding
        // autour du cadran), 22vmin en fluide, plafond 128px.
        'leading-[0.85]',
        pulsing ? 'countdown-pulse' : '',
      ].join(' ')}
      style={{ fontSize: 'clamp(64px, 22vmin, 128px)' }}
    >
      {format(seconds)}
    </div>
  );
}
