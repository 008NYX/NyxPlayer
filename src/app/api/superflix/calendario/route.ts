import { NextResponse } from "next/server";
import { getCalendar } from "@/services/content";
import { isKidsSession } from "@/lib/kidsServer";
import { logServerError } from "@/lib/apiError";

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
    return NextResponse.json(
      { ok: true, data },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (e: unknown) {
    logServerError("superflix/calendario", e);
    return NextResponse.json(
      { ok: false, error: "Não foi possível carregar o calendário agora.", data: [] },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
