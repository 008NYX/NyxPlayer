import { NextResponse } from 'next/server';
import { getKidsHome, getPopular, getTopRated, getTrendingAll } from '@/services/tmdb';
import { isKidsSession } from '@/lib/kidsServer';
import type { TmdbDetails } from '@/types';
import { logServerError } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

type Item = TmdbDetails & { kind: 'filme' | 'serie' };

function toItems(list: (TmdbDetails & { media_type?: string })[], forced?: 'filme' | 'serie'): Item[] {
  const seen = new Set<string>();
  const out: Item[] = [];
  for (const d of list) {
    if (!d || !d.id || !d.poster_path) continue;
    const title = d.title || d.name;
    if (!title) continue;
    const kind: 'filme' | 'serie' = forced || (d.media_type === 'tv' ? 'serie' : 'filme');
    const key = `${kind}:${d.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...d, title, kind });
    if (out.length >= 18) break;
  }
  return out;
}

// Categorias extras da tela inicial, montadas com os destaques do TMDB.
export async function GET() {
  try {
    if (await isKidsSession()) {
      const data = await getKidsHome();
      return NextResponse.json({ ok: true, kids: true, data }, { headers: { 'Cache-Control': 'private, no-store' } });
    }

    const [week, day, topMovies, topSeries, popMovies, popSeries] = await Promise.all([
      getTrendingAll('week'),
      getTrendingAll('day'),
      getTopRated('filme'),
      getTopRated('serie'),
      getPopular('filme'),
      getPopular('serie'),
    ]);

    const data = [
      { id: 'melhores-semana', title: 'Os melhores da semana', eyebrow: 'Destaques da semana', items: toItems(week) },
      { id: 'em-alta', title: 'Em alta agora', eyebrow: 'Todo mundo está vendo', items: toItems(day) },
      { id: 'aclamados-filmes', title: 'Filmes aclamados pela crítica', eyebrow: 'Notas altas', href: '/filmes', items: toItems(topMovies, 'filme') },
      { id: 'aclamadas-series', title: 'Séries aclamadas pela crítica', eyebrow: 'Notas altas', href: '/series', items: toItems(topSeries, 'serie') },
      { id: 'populares-filmes', title: 'Filmes populares', eyebrow: 'Bombando agora', href: '/filmes', items: toItems(popMovies, 'filme') },
      { id: 'populares-series', title: 'Séries populares', eyebrow: 'Bombando agora', href: '/series', items: toItems(popSeries, 'serie') },
    ].filter((c) => c.items.length > 0);

    return NextResponse.json(
      { ok: true, data },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (e: unknown) {
    logServerError('tmdb/home', e);
    return NextResponse.json(
      { ok: false, error: 'Não foi possível carregar os destaques agora.', data: [] },
      { status: 502, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}
