import { NextRequest, NextResponse } from "next/server";
import { getDetails, getSeason } from "@/services/tmdb";
import { isKidsSafe } from "@/lib/kids";
import { isKidsSession } from "@/lib/kidsServer";
import { logServerError } from "@/lib/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id") || "";
  const seasonRaw = Number(searchParams.get("season") || "1");
  const season = Number.isFinite(seasonRaw) ? Math.max(0, Math.min(200, Math.floor(seasonRaw))) : 1;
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
    if (!data) {
      return NextResponse.json(
        { ok: false, error: 'Temporada não encontrada' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    return NextResponse.json(
      { ok: true, data },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (e: unknown) {
    logServerError('tmdb/season', e);
    return NextResponse.json(
      { ok: false, error: 'Não foi possível carregar a temporada agora.' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
