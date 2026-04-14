'use client';

import { useCallback, useEffect, useState } from 'react';
import type { IntervalGpsData, SessionConfig } from '@/types/session';
import type { StravaUploadStatus } from '@/types/strava';
import {
  getStravaTokens,
  clearStravaTokens,
  getValidAccessToken,
  buildOAuthUrl,
  uploadToStrava,
} from '@/lib/strava';
import { generateTcx } from '@/lib/tcx';

interface Props {
  intervals: IntervalGpsData[];
  config: SessionConfig;
}

const STRAVA_ORANGE = '#FC4C02';

export function StravaConnectButton({ intervals, config }: Props) {
  const [connected, setConnected] = useState(false);
  const [athleteName, setAthleteName] = useState('');
  const [status, setStatus] = useState<StravaUploadStatus>('idle');
  const [activityUrl, setActivityUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const tokens = getStravaTokens();
    if (tokens) {
      setConnected(true);
      setAthleteName(tokens.athlete_name);
    }
  }, []);

  const handleConnect = () => {
    window.location.href = buildOAuthUrl();
  };

  const handleDisconnect = () => {
    clearStravaTokens();
    setConnected(false);
    setAthleteName('');
    setStatus('idle');
  };

  const handleUpload = useCallback(async () => {
    setStatus('uploading');
    setErrorMsg('');

    const token = await getValidAccessToken();
    if (!token) {
      setConnected(false);
      setStatus('error');
      setErrorMsg('Session Strava expirée. Reconnecte-toi.');
      return;
    }

    const tcx = generateTcx(intervals, config);
    if (!tcx) {
      setStatus('error');
      setErrorMsg('Aucune donnée GPS à envoyer.');
      return;
    }

    setStatus('polling');
    const activityName = `Fract \u2014 ${config.name}`;
    const result = await uploadToStrava(tcx, activityName, token);

    if ('activityId' in result) {
      setStatus('success');
      setActivityUrl(
        `https://www.strava.com/activities/${result.activityId}`,
      );
    } else {
      setStatus('error');
      setErrorMsg(result.error);
    }
  }, [intervals, config]);

  // --- Not connected ---
  if (!connected) {
    return (
      <div className="rise-in mt-6 flex w-full max-w-xs flex-col items-center gap-2" style={{ animationDelay: '380ms' }}>
        <button
          type="button"
          onClick={handleConnect}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl font-display text-sm font-bold uppercase tracking-[0.18em] text-white hover:brightness-110 active:brightness-90 motion-safe:transition-[filter]"
          style={{ backgroundColor: STRAVA_ORANGE }}
        >
          <StravaLogo />
          Connecter Strava
        </button>
      </div>
    );
  }

  // --- Connected ---
  return (
    <div className="rise-in mt-6 flex w-full max-w-xs flex-col items-center gap-2" style={{ animationDelay: '380ms' }}>
      {status === 'idle' && (
        <>
          <button
            type="button"
            onClick={handleUpload}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl font-display text-sm font-bold uppercase tracking-[0.18em] text-white hover:brightness-110 active:brightness-90 motion-safe:transition-[filter]"
            style={{ backgroundColor: STRAVA_ORANGE }}
          >
            <StravaLogo />
            Envoyer vers Strava
          </button>
          <p className="text-[10px] text-ink-primary/40">
            Connect&eacute; : {athleteName}
            {' \u00B7 '}
            <button
              type="button"
              onClick={handleDisconnect}
              className="underline hover:text-ink-primary/60"
            >
              D&eacute;connecter
            </button>
          </p>
        </>
      )}

      {(status === 'uploading' || status === 'polling') && (
        <div className="flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-black/10">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          <span className="font-display text-xs font-bold uppercase tracking-eyebrow text-ink-primary/70">
            {status === 'uploading' ? 'Envoi...' : 'Traitement Strava...'}
          </span>
        </div>
      )}

      {status === 'success' && (
        <a
          href={activityUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl font-display text-sm font-bold uppercase tracking-[0.18em] text-white hover:brightness-110 active:brightness-90 motion-safe:transition-[filter]"
          style={{ backgroundColor: '#22C55E' }}
        >
          Voir sur Strava &rarr;
        </a>
      )}

      {status === 'error' && (
        <div className="flex w-full flex-col items-center gap-2">
          <p className="text-xs text-red-300">{errorMsg}</p>
          <button
            type="button"
            onClick={handleUpload}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl font-display text-sm font-bold uppercase tracking-[0.18em] text-white hover:brightness-110 active:brightness-90 motion-safe:transition-[filter]"
            style={{ backgroundColor: STRAVA_ORANGE }}
          >
            R&eacute;essayer
          </button>
        </div>
      )}
    </div>
  );
}

function StravaLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169" />
    </svg>
  );
}
