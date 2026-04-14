import type { IntervalGpsData } from '@/types/session';
import { formatPace, formatDistance } from '@/lib/gps';

interface IntervalTableProps {
  intervals: IntervalGpsData[];
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  if (m === 0) return `${s}s`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function IntervalTable({ intervals }: IntervalTableProps) {
  const efforts = intervals.filter((i) => i.phase === 'effort');
  if (efforts.length === 0) return null;

  const totalDistance = efforts.reduce((sum, i) => sum + i.distanceMeters, 0);
  const totalDuration = efforts.reduce((sum, i) => sum + i.durationSeconds, 0);
  const avgPace =
    totalDistance >= 10
      ? (totalDuration / 60) / (totalDistance / 1000)
      : null;

  return (
    <div
      className="rise-in mt-6 w-full max-w-xs overflow-hidden rounded-xl border border-white/15 bg-black/10 backdrop-blur-[2px]"
      style={{ animationDelay: '360ms' }}
    >
      <table className="w-full text-center font-mono text-xs tabular-nums">
        <thead>
          <tr className="border-b border-white/10 font-display text-[9px] font-extrabold uppercase tracking-eyebrow text-ink-primary/55">
            <th className="px-2 py-2">#</th>
            <th className="px-2 py-2">Allure</th>
            <th className="px-2 py-2">Dist.</th>
            <th className="px-2 py-2">Dur&eacute;e</th>
          </tr>
        </thead>
        <tbody>
          {efforts.map((interval, idx) => (
            <tr
              key={idx}
              className="border-b border-white/5 text-ink-primary/85"
            >
              <td className="px-2 py-1.5">{idx + 1}</td>
              <td className="px-2 py-1.5">
                {interval.paceMinPerKm !== null
                  ? `${formatPace(interval.paceMinPerKm)}/km`
                  : '\u2014'}
              </td>
              <td className="px-2 py-1.5">
                {formatDistance(interval.distanceMeters)}
              </td>
              <td className="px-2 py-1.5">
                {formatDuration(interval.durationSeconds)}
              </td>
            </tr>
          ))}
        </tbody>
        {efforts.length > 1 && (
          <tfoot>
            <tr className="border-t border-white/15 font-bold text-ink-primary">
              <td className="px-2 py-2">Moy</td>
              <td className="px-2 py-2">
                {avgPace !== null ? `${formatPace(avgPace)}/km` : '\u2014'}
              </td>
              <td className="px-2 py-2">{formatDistance(totalDistance)}</td>
              <td className="px-2 py-2">{formatDuration(totalDuration)}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
