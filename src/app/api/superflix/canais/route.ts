import { NextRequest, NextResponse } from "next/server";
import { getChannels, getChannelCategories } from "@/services/superflix";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || undefined;
  const genre = searchParams.get("genre") || undefined;
  const categories = searchParams.get("categories");
  try {
    if (categories) {
      const data = await getChannelCategories();
      return NextResponse.json({ ok: true, data });
    }
    const data = await getChannels({ q, genre });
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro ao buscar canais";
    return NextResponse.json({ ok: false, error: msg }, { status: 502 });
  }
}
