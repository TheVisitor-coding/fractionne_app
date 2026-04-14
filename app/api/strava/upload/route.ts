import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const accessToken = request.headers
    .get('Authorization')
    ?.replace('Bearer ', '');

  if (!accessToken) {
    return NextResponse.json({ error: 'No token' }, { status: 401 });
  }

  const formData = await request.formData();

  const response = await fetch('https://www.strava.com/api/v3/uploads', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  });

  const data: unknown = await response.json();
  return NextResponse.json(data, { status: response.status });
}

export async function GET(request: Request) {
  const accessToken = request.headers
    .get('Authorization')
    ?.replace('Bearer ', '');

  if (!accessToken) {
    return NextResponse.json({ error: 'No token' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const uploadId = searchParams.get('id');

  if (!uploadId) {
    return NextResponse.json({ error: 'Missing upload id' }, { status: 400 });
  }

  const response = await fetch(
    `https://www.strava.com/api/v3/uploads/${uploadId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );

  const data: unknown = await response.json();
  return NextResponse.json(data, { status: response.status });
}
