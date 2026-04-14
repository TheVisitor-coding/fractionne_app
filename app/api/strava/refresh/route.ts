import { NextResponse } from 'next/server';

interface StravaRefreshResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  message?: string;
}

export async function POST(request: Request) {
  const body: unknown = await request.json();

  if (
    !body ||
    typeof body !== 'object' ||
    !('refresh_token' in body) ||
    typeof (body as { refresh_token: unknown }).refresh_token !== 'string'
  ) {
    return NextResponse.json(
      { error: 'Missing refresh_token' },
      { status: 400 },
    );
  }

  const { refresh_token } = body as { refresh_token: string };

  const response = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      refresh_token,
      grant_type: 'refresh_token',
    }),
  });

  const data = (await response.json()) as StravaRefreshResponse;

  if (!response.ok) {
    return NextResponse.json(
      { error: data.message ?? 'Token refresh failed' },
      { status: 400 },
    );
  }

  return NextResponse.json({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
  });
}
