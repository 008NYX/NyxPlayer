import { NextResponse } from "next/server";
import { getCalendar } from "@/services/content";
import { isKidsSession } from "@/lib/kidsServer";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    if (await isKidsSession()) {
      return NextResponse.json(
        { ok: false, code: "KIDS_BLOCKED", error: "Disponível apenas para perfis de adultos.", data: [] },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    const data = await getCalendar();
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro ao buscar calendário";
    return NextResponse.json({ ok: false, error: msg, data: [] }, { status: 502 });
  }
}
