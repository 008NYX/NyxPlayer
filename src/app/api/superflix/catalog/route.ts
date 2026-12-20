import { NextRequest, NextResponse } from "next/server";
import { getCatalog, getByGenre } from "@/services/content";
import { isKidsSession } from "@/lib/kidsServer";
import { logServerError } from "@/lib/apiError";
import { MediaKind } from "@/types";

export const dynamic = "force-dynamic";

const KINDS: MediaKind[] = ["filme", "serie", "anime", "dorama"];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawCategory = (searchParams.get("category") || "filme") as MediaKind;
  const category: MediaKind = KINDS.includes(rawCategory) ? rawCategory : "filme";
  const genero = searchParams.get("genero") || undefined;
  const type = searchParams.get("type") === "imdb" ? "imdb" : "tmdb";
  const rawLimit = Number(searchParams.get("limit") || 0);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(50, Math.floor(rawLimit)) : undefined;
  try {
    if (await isKidsSession()) {
      return NextResponse.json(
        { ok: false, code: "KIDS_BLOCKED", error: "Catálogo geral indisponível no perfil Kids.", data: [] },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    const ids = genero ? await getByGenre(category, genero, type) : await getCatalog(category, type);
    const data = limit ? ids.slice(0, limit) : ids;
    return NextResponse.json(
      { ok: true, data },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (e: unknown) {
    logServerError("superflix/catalog", e);
    return NextResponse.json(
      { ok: false, error: "Não foi possível carregar o catálogo agora.", data: [] },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
