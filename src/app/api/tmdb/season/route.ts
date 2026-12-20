import { NextRequest, NextResponse } from "next/server";
import { getDetails, getSeason } from "@/services/tmdb";
import { isKidsSafe } from "@/lib/kids";
import { isKidsSession } from "@/lib/kidsServer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  const season = Number(searchParams.get("season") || "1");
  if (!id) return NextResponse.json({ ok: false, error: 'id obrigatório' }, { status: 400 });
  try {
    if (await isKidsSession()) {
      const details = await getDetails("serie", id);
      if (!isKidsSafe(details, "serie")) {
        return NextResponse.json(
          { ok: false, code: "KIDS_BLOCKED", error: "Este título não está disponível no perfil Kids." },
          { status: 403, headers: { "Cache-Control": "no-store" } }
        );
      }
    }
    const data = await getSeason(id, season);
    if (!data) return NextResponse.json({ ok: false, error: 'Temporada não encontrada' }, { status: 404 });
    return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 's-maxage=3600, stale-while-revalidate=86400' } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Erro TMDB';
    return NextResponse.json({ ok: false, error: msg }, { status: 502 });
  }
}
