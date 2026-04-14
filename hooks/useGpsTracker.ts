'use client';

import { useCallback, useRef } from 'react';
import type { Phase, GpsPoint, IntervalGpsData } from '@/types/session';
import {
  isGpsAvailable,
  MAX_ACCURACY_M,
  computeIntervalData,
} from '@/lib/gps';

interface GpsTrackerRef {
  watchId: number | null;
  currentPoints: GpsPoint[];
  currentIntervalStartMs: number;
  completedIntervals: IntervalGpsData[];
  lastEffortInterval: IntervalGpsData | null;
  active: boolean;
}

function createRef(): GpsTrackerRef {
  return {
    watchId: null,
    currentPoints: [],
    currentIntervalStartMs: 0,
    completedIntervals: [],
    lastEffortInterval: null,
    active: false,
  };
}

export function useGpsTracker() {
  const ref = useRef<GpsTrackerRef>(createRef());

  const startTracking = useCallback((): Promise<boolean> => {
    if (!isGpsAvailable()) return Promise.resolve(false);

    const r = ref.current;
    // Déjà actif
    if (r.active) return Promise.resolve(true);

    return new Promise<boolean>((resolve) => {
      let resolved = false;

      r.watchId = navigator.geolocation.watchPosition(
        (position) => {
          const point: GpsPoint = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            altitude: position.coords.altitude,
            timestamp: position.timestamp,
            accuracy: position.coords.accuracy,
          };

          // Filtrer les points trop imprécis
          if (point.accuracy > MAX_ACCURACY_M) return;

          // Activer le tracking dès le premier point valide, même si
          // le timeout a déjà résolu la Promise en false.
          if (!r.active) {
            r.active = true;
            r.currentIntervalStartMs = Date.now();
          }

          r.currentPoints.push(point);

          if (!resolved) {
            resolved = true;
            resolve(true);
          }
        },
        () => {
          if (!resolved) {
            resolved = true;
            resolve(false);
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 2000,
          timeout: 5000,
        },
      );
    });
  }, []);

  const markInterval = useCallback(
    (phase: Phase, rep: number, set: number): IntervalGpsData | null => {
      const r = ref.current;
      if (!r.active) return null;

      const now = Date.now();
      let result: IntervalGpsData | null = null;

      if (r.currentPoints.length >= 2) {
        result = computeIntervalData(
          phase,
          rep,
          set,
          [...r.currentPoints],
          r.currentIntervalStartMs,
          now,
        );
        r.completedIntervals.push(result);

        if (phase === 'effort') {
          r.lastEffortInterval = result;
        }
      }

      // Reset pour le prochain intervalle
      r.currentPoints = [];
      r.currentIntervalStartMs = now;

      return result;
    },
    [],
  );

  const stopTracking = useCallback((): IntervalGpsData[] => {
    const r = ref.current;
    if (r.watchId !== null) {
      navigator.geolocation.clearWatch(r.watchId);
      r.watchId = null;
    }
    r.active = false;
    const intervals = [...r.completedIntervals];
    // Reset pour la prochaine session
    r.completedIntervals = [];
    r.currentPoints = [];
    r.lastEffortInterval = null;
    return intervals;
  }, []);

  const getLastEffortInterval = useCallback((): IntervalGpsData | null => {
    return ref.current.lastEffortInterval;
  }, []);

  return { startTracking, markInterval, stopTracking, getLastEffortInterval };
}
