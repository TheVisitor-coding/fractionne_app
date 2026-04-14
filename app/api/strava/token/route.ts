import { NextResponse } from 'next/server';

interface StravaOAuthResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete: {
    id: number;
    firstname: string;
  };
  message?: string;
}

export async function POST(request: Request) {
  const body: unknown = await request.json();

  if (
    !body ||
    typeof body !== 'object' ||
    !('code' in body) ||
    typeof (body as { code: unknown }).code !== 'string'
  ) {
    return NextResponse.json({ error: 'Missing code' }, { status: 400 });
  }

  const { code } = body as { code: string };

  const response = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: process.env.STRAVA_CLIENT_ID,
      client_secret: process.env.STRAVA_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
    }),
  });

  const data = (await response.json()) as StravaOAuthResponse;

  if (!response.ok) {
    return NextResponse.json(
      { error: data.message ?? 'OAuth exchange failed' },
      { status: 400 },
    );
  }

  return NextResponse.json({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at,
    athlete: {
      id: data.athlete.id,
      firstname: data.athlete.firstname,
    },
  });
}
