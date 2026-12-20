import { NextRequest, NextResponse } from "next/server";
import { getChannels, getChannelCategories } from "@/services/content";
import { canWatchNow } from "@/lib/authServer";
import { isKidsSession } from "@/lib/kidsServer";
import { logServerError } from "@/lib/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || undefined;
  const genre = searchParams.get("genre") || undefined;
  const categories = searchParams.get("categories");
  try {
    if (await isKidsSession()) {
      return NextResponse.json(
        { ok: false, code: "KIDS_BLOCKED", error: "Canais indisponíveis no perfil Kids.", data: [] },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (categories) {
      const data = await getChannelCategories();
      return NextResponse.json({ ok: true, data });
    }
    const data = await getChannels({ q, genre });
    // Sem conta válida, o link do player não sai do servidor.
    const authed = await canWatchNow();
    const safe = authed ? data : data.map((channel) => ({ ...channel, embed_url: undefined }));
    return NextResponse.json(
      { ok: true, data: safe },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (e: unknown) {
    logServerError("superflix/canais", e);
    return NextResponse.json({ ok: false, error: "Não foi possível carregar os canais agora." }, { status: 502 });
  }
}
