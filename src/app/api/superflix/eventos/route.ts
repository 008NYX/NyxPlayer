import { NextRequest, NextResponse } from "next/server";
import { getEvents, getEventCategories } from "@/services/superflix";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || undefined;
  const categories = searchParams.get("categories");
  try {
    if (categories) {
      const data = await getEventCategories();
      return NextResponse.json({ ok: true, data });
    }
    const data = await getEvents({ q });
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "s-maxage=120, stale-while-revalidate=300" } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro ao buscar eventos";
    return NextResponse.json({ ok: false, error: msg }, { status: 502 });
  }
}
