import { NextRequest, NextResponse } from 'next/server';
import releases from '@/data/appReleases.json';

export const dynamic = 'force-dynamic';

type Release = {
  versionCode: number;
  versionName: string;
  url: string;
  sha256: string;
  size: number;
  notes?: string;
  publishedAt?: string;
};

export async function GET(req: NextRequest) {
  const variant = req.nextUrl.searchParams.get('variant') === 'tv' ? 'tv' : 'phone';
  const release = (releases as Record<string, Release | undefined>)[variant];
  if (!release || !release.versionCode || !release.sha256 || !release.url) {
    return NextResponse.json(
      { ok: false, error: 'Nenhuma atualização disponível.' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  return NextResponse.json(
    { ok: true, variant, ...release },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
