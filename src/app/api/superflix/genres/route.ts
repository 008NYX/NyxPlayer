import { NextResponse } from "next/server";
import { getGenres } from "@/services/superflix";
import type { MediaKind } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const kind = (searchParams.get("kind") || "filme") as MediaKind;
  try {
    const data = await getGenres(kind);
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "s-maxage=600, stale-while-revalidate=1200" } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro ao buscar gêneros";
    return NextResponse.json({ ok: false, error: msg, data: [] }, { status: 502 });
  }
}
