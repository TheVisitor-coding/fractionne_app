'use client';

import type { Phase } from '@/types/session';
import { PHASE_LABELS } from '@/lib/phaseColors';

interface Props {
  phase: Phase;
}

/**
 * Eyebrow "· EFFORT ·" au-dessus du cadran. Sémantique live-region pour que
 * les lecteurs d'écran annoncent chaque changement de phase. `translate="no"`
 * évite les auto-traductions qui brouilleraient le signal.
 */
export function PhaseIndicator({ phase }: Props) {
  return (
    <div
      className="flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-eyebrow text-ink-primary/80 sm:text-xs"
      aria-live="polite"
      aria-atomic="true"
      translate="no"
    >
      <span aria-hidden className="h-[1px] w-6 bg-current opacity-50" />
      <span>{PHASE_LABELS[phase]}</span>
      <span aria-hidden className="h-[1px] w-6 bg-current opacity-50" />
    </div>
  );
}
