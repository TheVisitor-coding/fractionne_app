import type { IntervalGpsData } from '@/types/session';
import { formatPace, formatDistance } from '@/lib/gps';

interface PaceDisplayProps {
  interval: IntervalGpsData | null;
}

export function PaceDisplay({ interval }: PaceDisplayProps) {
  if (!interval) return null;

  return (
    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-ink-primary/60">
      {interval.paceMinPerKm !== null ? (
        <>
          {formatPace(interval.paceMinPerKm)}
          <span className="mx-1 text-ink-primary/35">/km</span>
          <span aria-hidden className="mx-1.5 text-ink-primary/30">
            &bull;
          </span>
          {formatDistance(interval.distanceMeters)}
        </>
      ) : (
        <span>&mdash;</span>
      )}
    </div>
  );
}
