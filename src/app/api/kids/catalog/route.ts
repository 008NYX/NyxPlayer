import { NextRequest, NextResponse } from 'next/server';
import { discoverKids } from '@/services/tmdb';
import type { MediaKind } from '@/types';

export const dynamic = 'force-dynamic';

const KINDS: MediaKind[] = ['filme', 'serie', 'anime', 'dorama'];

// Catálogo infantil: apenas títulos classificados até 12 anos com gênero kids/familiar.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const raw = (searchParams.get('kind') || 'filme').toLowerCase();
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
    const msg = e instanceof Error ? e.message : 'Erro ao buscar catálogo infantil';
    return NextResponse.json({ ok: false, error: msg, data: [], page, totalPages: 1, kind }, { status: 502 });
  }
}
