import { NextRequest, NextResponse } from "next/server";
import { getEvents, getEventCategories } from "@/services/content";
import { canWatchNow } from "@/lib/authServer";
import { isKidsSession } from "@/lib/kidsServer";
import { logServerError } from "@/lib/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || undefined;
  const categories = searchParams.get("categories");
  try {
    if (await isKidsSession()) {
      return NextResponse.json(
        { ok: false, code: "KIDS_BLOCKED", error: "Eventos indisponíveis no perfil Kids.", data: [] },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (categories) {
      const data = await getEventCategories();
      return NextResponse.json({ ok: true, data });
    }
    const data = await getEvents({ q });
    // Sem conta válida, os links de reprodução não saem do servidor.
    const authed = await canWatchNow();
    const safe = authed
      ? data
      : data.map((event) => {
          const { play_event_url: _play, page_url: _page, play_event_direct_url: _direct, embeds: _embeds, ...rest } = event;
          void _play;
          void _page;
          void _direct;
          void _embeds;
          return rest;
        });
    return NextResponse.json(
      { ok: true, data: safe },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (e: unknown) {
    logServerError("superflix/eventos", e);
    return NextResponse.json({ ok: false, error: "Não foi possível carregar os eventos agora." }, { status: 502 });
  }
}
