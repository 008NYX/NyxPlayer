import { NextResponse } from "next/server";
import { getGuide } from "@/services/content";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getGuide();
    return NextResponse.json(
      { ok: true, data },
      { headers: { "Cache-Control": "s-maxage=1800, stale-while-revalidate=3600" } }
    );
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro ao carregar guia";
    return NextResponse.json({ ok: false, error: msg }, { status: 502 });
  }
}
