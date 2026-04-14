import type { StravaTokens, StravaUploadResponse } from '@/types/strava';

const STORAGE_KEY = 'fract:strava';
const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 10;

// ---------------------------------------------------------------------------
// Token management (localStorage)
// ---------------------------------------------------------------------------

export function getStravaTokens(): StravaTokens | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StravaTokens;
  } catch {
    return null;
  }
}

export function saveStravaTokens(tokens: StravaTokens): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
}

export function clearStravaTokens(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function isTokenExpired(tokens: StravaTokens): boolean {
  return Date.now() / 1000 >= tokens.expires_at - 300; // 5 min margin
}

export async function getValidAccessToken(): Promise<string | null> {
  const tokens = getStravaTokens();
  if (!tokens) return null;

  if (!isTokenExpired(tokens)) {
    return tokens.access_token;
  }

  try {
    const res = await fetch('/api/strava/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: tokens.refresh_token }),
    });

    if (!res.ok) {
      clearStravaTokens();
      return null;
    }

    const data = (await res.json()) as {
      access_token: string;
      refresh_token: string;
      expires_at: number;
    };

    saveStravaTokens({
      ...tokens,
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at,
    });

    return data.access_token;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// OAuth URL
// ---------------------------------------------------------------------------

export function buildOAuthUrl(): string {
  const clientId = process.env.NEXT_PUBLIC_STRAVA_CLIENT_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  const redirectUri = encodeURIComponent(`${appUrl}/strava/callback`);
  return (
    `https://www.strava.com/oauth/authorize` +
    `?client_id=${clientId}` +
    `&redirect_uri=${redirectUri}` +
    `&response_type=code` +
    `&scope=read,activity:write` +
    `&approval_prompt=auto`
  );
}

// ---------------------------------------------------------------------------
// Upload
// ---------------------------------------------------------------------------

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function uploadToStrava(
  tcxContent: string,
  activityName: string,
  accessToken: string,
): Promise<{ activityId: number } | { error: string }> {
  const blob = new Blob([tcxContent], { type: 'application/xml' });
  const formData = new FormData();
  formData.append('file', blob, 'fract-session.tcx');
  formData.append('data_type', 'tcx');
  formData.append('name', activityName);
  formData.append('sport_type', 'Run');

  // --- Upload ---
  const uploadRes = await fetch('/api/strava/upload', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  });

  if (!uploadRes.ok) {
    const err = (await uploadRes.json()) as { error?: string };
    return { error: err.error ?? `Upload failed (${uploadRes.status})` };
  }

  const upload = (await uploadRes.json()) as StravaUploadResponse;

  if (upload.error) {
    return { error: upload.error };
  }

  // Strava peut retourner l'activity_id immédiatement si le processing est instantané
  if (upload.activity_id) {
    return { activityId: upload.activity_id };
  }

  // --- Polling ---
  for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
    await delay(POLL_INTERVAL_MS);

    const pollRes = await fetch(`/api/strava/upload?id=${upload.id}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!pollRes.ok) continue;

    const status = (await pollRes.json()) as StravaUploadResponse;

    if (status.error) {
      return { error: status.error };
    }

    if (status.activity_id) {
      return { activityId: status.activity_id };
    }
  }

  return { error: 'Le traitement Strava a pris trop de temps. Réessaie.' };
}
