import { NextResponse } from "next/server";
import { getCalendar } from "@/services/superflix";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getCalendar();
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro ao buscar calendário";
    return NextResponse.json({ ok: false, error: msg, data: [] }, { status: 502 });
  }
}
