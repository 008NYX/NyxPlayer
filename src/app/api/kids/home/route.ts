import { NextResponse } from 'next/server';
import { getKidsHome } from '@/services/tmdb';
import { logServerError } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

// Home infantil dedicada: nunca compartilha cache com a home adulta.
export async function GET() {
  try {
    const data = await getKidsHome();
    return NextResponse.json(
      { ok: true, kids: true, data },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (e: unknown) {
    logServerError('kids/home', e);
    return NextResponse.json(
      { ok: false, error: 'Não foi possível carregar os destaques infantis agora.', data: [] },
      { status: 502, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
