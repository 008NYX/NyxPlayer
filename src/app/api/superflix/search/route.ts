import { NextResponse } from "next/server";
import { search } from "@/services/superflix";
import { searchMulti } from "@/services/tmdb";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const limit = Math.min(30, Math.max(1, Number(searchParams.get("limit") || "20")));
  if (!q) return NextResponse.json({ ok: true, data: { channels: [], events: [], titles: [] } });
  try {
    const [sf, tmdb] = await Promise.all([
      search(q, limit).catch(() => ({ channels: [], events: [], meta: undefined })),
      searchMulti(q).catch(() => []),
    ]);
    const titles = (tmdb || []).slice(0, limit).map((t: any) => ({
      id: String(t.id),
      media_type: t.media_type === 'movie' ? 'filme' : 'serie',
      title: t.title || t.name || '',
      poster_path: t.poster_path || null,
      backdrop_path: t.backdrop_path || null,
      year: (t.release_date || t.first_air_date || '').slice(0, 4),
      vote_average: t.vote_average || 0,
      overview: t.overview || '',
      adult: !!t.adult,
    }));
    return NextResponse.json({ ok: true, data: { ...sf, titles } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro na busca";
    return NextResponse.json({ ok: false, error: msg, data: { channels: [], events: [], titles: [] } }, { status: 502 });
  }
}
