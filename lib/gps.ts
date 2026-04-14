import type { Phase, GpsPoint, IntervalGpsData } from '@/types/session';

export const MAX_ACCURACY_M = 30;
export const MIN_DISTANCE_FOR_PACE_M = 10;

export function isGpsAvailable(): boolean {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

/** Déclenche le prompt de permission GPS (fire-and-forget, idempotent). */
export async function requestGpsPermission(): Promise<boolean> {
  if (!isGpsAvailable()) return false;
  try {
    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: Infinity,
      });
    });
    return pos !== null;
  } catch {
    return false;
  }
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000; // rayon Terre en mètres
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculatePathDistance(points: GpsPoint[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    total += haversineDistance(prev.lat, prev.lng, curr.lat, curr.lng);
  }
  return total;
}

export function computeIntervalData(
  phase: Phase,
  rep: number,
  set: number,
  points: GpsPoint[],
  startMs: number,
  endMs: number,
): IntervalGpsData {
  const distanceMeters = points.length >= 2 ? calculatePathDistance(points) : 0;
  const durationSeconds = (endMs - startMs) / 1000;
  const paceMinPerKm =
    distanceMeters >= MIN_DISTANCE_FOR_PACE_M
      ? (durationSeconds / 60) / (distanceMeters / 1000)
      : null;

  return {
    phase,
    rep,
    set,
    points,
    distanceMeters,
    durationSeconds,
    paceMinPerKm,
  };
}

export function formatPace(paceMinPerKm: number): string {
  const minutes = Math.floor(paceMinPerKm);
  const seconds = Math.round((paceMinPerKm - minutes) * 60);
  return `${minutes}'${seconds.toString().padStart(2, '0')}`;
}

export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)}km`;
  }
  return `${Math.round(meters)}m`;
}
