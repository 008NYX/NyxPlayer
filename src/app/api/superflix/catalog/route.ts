import { NextRequest, NextResponse } from "next/server";
import { getCatalog, getByGenre } from "@/services/content";
import { isKidsSession } from "@/lib/kidsServer";
import { MediaKind } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = (searchParams.get("category") || "filme") as MediaKind;
  const genero = searchParams.get("genero") || undefined;
  const type = (searchParams.get("type") as "tmdb" | "imdb") || "tmdb";
  const limit = Number(searchParams.get("limit") || 0) || undefined;
  try {
    if (await isKidsSession()) {
      return NextResponse.json(
        { ok: false, code: "KIDS_BLOCKED", error: "Catálogo geral indisponível no perfil Kids.", data: [] },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    const ids = genero ? await getByGenre(category, genero, type) : await getCatalog(category, type);
    const data = limit ? ids.slice(0, limit) : ids;
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro ao buscar catálogo";
    return NextResponse.json({ ok: false, error: msg, data: [] }, { status: 502 });
  }
}
