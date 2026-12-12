import { NextRequest, NextResponse } from "next/server";
import { getSeason } from "@/services/tmdb";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  const season = Number(searchParams.get("season") || "1");
  if (!id) return NextResponse.json({ ok: false, error: 'id obrigatório' }, { status: 400 });
  try {
    const data = await getSeason(id, season);
    if (!data) return NextResponse.json({ ok: false, error: 'Temporada não encontrada' }, { status: 404 });
    return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 's-maxage=3600, stale-while-revalidate=86400' } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Erro TMDB';
    return NextResponse.json({ ok: false, error: msg }, { status: 502 });
  }
}
