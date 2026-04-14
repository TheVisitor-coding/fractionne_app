'use client';

import { useEffect, useState } from 'react';
import { vibrate, VIBRATION_PATTERNS } from '@/lib/feedback';
import { NoiseOverlay } from '@/components/NoiseOverlay';

export function CountdownOverlay({ onComplete }: { onComplete: () => void }) {
  const [count, setCount] = useState(3);

  // Vibrate on initial render for "3"
  useEffect(() => {
    vibrate(VIBRATION_PATTERNS.countdownTick);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setCount((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          // Small delay so "1" is visible for a full beat
          setTimeout(onComplete, 0);
          return 0;
        }
        vibrate(VIBRATION_PATTERNS.countdownTick);
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [onComplete]);

  return (
    <main
      className="no-select relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden"
      style={{ backgroundColor: '#0A0E1A', minHeight: '100svh' }}
    >
      <NoiseOverlay />
      {count > 0 && (
        <div
          className="countdown-pulse relative z-10 font-mono font-bold tabular-nums leading-[0.85] tracking-[-0.02em] text-ink-primary"
          style={{ fontSize: 'clamp(64px, 22vmin, 128px)' }}
          role="status"
          aria-live="assertive"
        >
          {count}
        </div>
      )}
    </main>
  );
}
