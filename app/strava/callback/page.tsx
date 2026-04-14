'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { saveStravaTokens, buildOAuthUrl } from '@/lib/strava';
import { PHASE_COLORS } from '@/lib/phaseColors';
import { NoiseOverlay } from '@/components/NoiseOverlay';
import type { StravaTokens } from '@/types/strava';

type Status = 'loading' | 'success' | 'error';

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<Status>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const exchanged = useRef(false);

  useEffect(() => {
    if (exchanged.current) return;
    exchanged.current = true;

    const code = searchParams.get('code');
    if (!code) {
      setStatus('error');
      setErrorMsg('Code d\u2019autorisation manquant.');
      return;
    }

    (async () => {
      try {
        const res = await fetch('/api/strava/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });

        if (!res.ok) {
          const err = (await res.json()) as { error?: string };
          throw new Error(err.error ?? 'Erreur OAuth');
        }

        const data = (await res.json()) as {
          access_token: string;
          refresh_token: string;
          expires_at: number;
          athlete: { id: number; firstname: string };
        };

        const tokens: StravaTokens = {
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          expires_at: data.expires_at,
          athlete_id: data.athlete.id,
          athlete_name: data.athlete.firstname,
        };

        saveStravaTokens(tokens);
        setStatus('success');
        router.push('/recap');
      } catch (err) {
        setStatus('error');
        setErrorMsg(
          err instanceof Error ? err.message : 'Erreur de connexion Strava',
        );
      }
    })();
  }, [searchParams, router]);

  return (
    <main
      className="relative flex min-h-dvh w-full flex-col items-center justify-center px-6 text-center text-ink-primary"
      style={{ backgroundColor: PHASE_COLORS.done }}
    >
      <NoiseOverlay />

      {status === 'loading' && (
        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          <p className="font-display text-sm font-bold uppercase tracking-eyebrow text-ink-primary/70">
            Connexion en cours...
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="relative z-10 flex flex-col items-center gap-6">
          <p className="font-display text-sm font-bold uppercase tracking-eyebrow text-ink-primary/70">
            Erreur de connexion
          </p>
          <p className="max-w-xs text-sm text-ink-primary/60">{errorMsg}</p>
          <a
            href={buildOAuthUrl()}
            className="rounded-xl bg-ink-primary px-6 py-3 font-display text-sm font-bold uppercase tracking-[0.18em]"
            style={{ color: PHASE_COLORS.done }}
          >
            R&eacute;essayer
          </a>
          <button
            type="button"
            onClick={() => router.push('/recap')}
            className="text-sm text-ink-primary/50 underline"
          >
            Retour au r&eacute;cap
          </button>
        </div>
      )}
    </main>
  );
}

export default function StravaCallbackPage() {
  return (
    <Suspense
      fallback={
        <main
          className="flex min-h-dvh items-center justify-center"
          style={{ backgroundColor: PHASE_COLORS.done }}
        >
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        </main>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
