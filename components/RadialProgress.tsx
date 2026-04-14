'use client';

import type { ReactNode } from 'react';

interface Props {
  remainingFraction: number;
  children: ReactNode;
}

const SIZE = 320;
const CX = SIZE / 2;
const CY = SIZE / 2;
const R = 140;
const STROKE = 10;
const CIRC = 2 * Math.PI * R;

/**
 * Cadran de chronographe. Dimensionné en `vmin` pour être le plus grand
 * possible en portrait tout en restant carré. Le `max-h-[70vh]` empêche
 * le cadran de pousser le footer (Pause/Stop) hors écran sur les petits
 * viewports : il se compresse en hauteur si nécessaire, et `aspect-square`
 * réduit la largeur en proportion.
 */
export function RadialProgress({ remainingFraction, children }: Props) {
  const frac = Math.max(0, Math.min(1, remainingFraction));
  const dashOffset = CIRC * (1 - frac);

  return (
    <div
      className="relative flex aspect-square w-[80vmin] max-w-[420px] items-center justify-center"
      style={{ maxHeight: '70vh' }}
      role="progressbar"
      aria-label="Progression de la phase"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(frac * 100)}
    >
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-white/30">
          {Array.from({ length: 60 }).map((_, i) => {
            const major = i % 5 === 0;
            const angle = (i * 360) / 60;
            const rad = ((angle - 90) * Math.PI) / 180;
            const r1 = R + 18;
            const r2 = R + (major ? 30 : 24);
            const x1 = CX + r1 * Math.cos(rad);
            const y1 = CY + r1 * Math.sin(rad);
            const x2 = CX + r2 * Math.cos(rad);
            const y2 = CY + r2 * Math.sin(rad);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                strokeWidth={major ? 3 : 1.5}
                opacity={major ? 0.55 : 0.3}
              />
            );
          })}
        </g>

        <circle
          cx={CX}
          cy={CY}
          r={R}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth={STROKE}
          className="text-white"
        />

        <circle
          cx={CX}
          cy={CY}
          r={R}
          fill="none"
          stroke="currentColor"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRC}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${CX} ${CY})`}
          className="text-white motion-safe:transition-[stroke-dashoffset] motion-safe:duration-200 motion-safe:ease-linear"
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center justify-center gap-2 text-center">
        {children}
      </div>
    </div>
  );
}
