import { NextRequest, NextResponse } from 'next/server';
import { discoverKids } from '@/services/tmdb';
import type { MediaKind } from '@/types';
import { logServerError } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

const KINDS: MediaKind[] = ['filme', 'serie', 'anime'];

// Catálogo infantil: apenas títulos classificados até 12 anos com gênero kids/familiar.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const raw = (searchParams.get('kind') || 'filme').toLowerCase();
  if (raw === 'dorama') {
    return NextResponse.json(
      { ok: false, code: 'KIDS_BLOCKED', error: 'Doramas não fazem parte do catálogo infantil.', data: [], page: 1, totalPages: 1, kind: raw },
      { status: 403, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
  const kind: MediaKind = (KINDS as string[]).includes(raw) ? (raw as MediaKind) : 'filme';
  const genre = /^\d{1,6}$/.test(searchParams.get('genre') || '') ? searchParams.get('genre')! : '';
  const page = Math.max(1, Math.min(20, Number(searchParams.get('page') || '1') || 1));

  try {
    const { items, totalPages } = await discoverKids(kind, { genre, page });
    // Devolve os mesmos campos do TMDB (poster_path etc.) para o card funcionar igual ao catálogo normal.
    const data = items.map((d) => ({ ...d, adult: false }));
    return NextResponse.json(
      { ok: true, data, page, totalPages, kind },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (e: unknown) {
    logServerError('kids/catalog', e);
    return NextResponse.json({ ok: false, error: 'Não foi possível carregar o catálogo infantil agora.', data: [], page, totalPages: 1, kind }, { status: 502 });
  }
}
