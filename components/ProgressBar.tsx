'use client';

interface Props {
  // Fraction restante (1 = plein, 0 = vide). La barre se vide au fil du temps.
  remainingFraction: number;
}

/**
 * Barre de progression horizontale. Gardée comme fallback / utilitaire
 * (ex : setup recap stats). En session, le composant dominant est
 * `RadialProgress`.
 *
 * Utilise `transform: scaleX()` plutôt que `width` animé — compositor-only,
 * conforme à la règle WIG "transform/opacity uniquement".
 */
export function ProgressBar({ remainingFraction }: Props) {
  const frac = Math.max(0, Math.min(1, remainingFraction));
  const pct = Math.round(frac * 100);
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-white/15"
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Progression de la phase"
    >
      <div
        className="h-full origin-left rounded-full bg-white motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-linear"
        style={{ transform: `scaleX(${frac})` }}
      />
    </div>
  );
}
