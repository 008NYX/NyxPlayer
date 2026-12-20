import { NextResponse } from "next/server";
import { search } from "@/services/content";
import { getDetails, searchMulti } from "@/services/tmdb";
import { isKidsSafe, isKidsSafeListItem } from "@/lib/kids";
import { isKidsSession } from "@/lib/kidsServer";
import { canWatchNow } from "@/lib/authServer";
import { logServerError } from "@/lib/apiError";

export const dynamic = "force-dynamic";

type TitleHit = {
  id: string;
  media_type: "filme" | "serie";
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  year: string;
  vote_average: number;
  overview: string;
  adult: boolean;
};

type RawTitle = {
  id?: number | string;
  media_type?: string;
  title?: string;
  name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  overview?: string;
  adult?: boolean;
};

function toTitle(t: RawTitle): TitleHit {
  return {
    id: String(t.id ?? ""),
    media_type: t.media_type === "movie" || t.media_type === "filme" ? "filme" : "serie",
    title: t.title || t.name || "",
    poster_path: t.poster_path || null,
    backdrop_path: t.backdrop_path || null,
    year: (t.release_date || t.first_air_date || "").slice(0, 4),
    vote_average: t.vote_average || 0,
    overview: t.overview || "",
    adult: !!t.adult,
  };
}

function stripKeys<T>(items: T[], keys: string[]): T[] {
  return items.map((item) => {
    if (!item || typeof item !== "object") return item;
    const clone: Record<string, unknown> = { ...(item as Record<string, unknown>) };
    for (const k of keys) delete clone[k];
    return clone as T;
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const rawLimit = Number(searchParams.get("limit") || "20");
  const limit = Number.isFinite(rawLimit) ? Math.min(30, Math.max(1, Math.floor(rawLimit))) : 20;
  if (!q) return NextResponse.json({ ok: true, data: { channels: [], events: [], titles: [] } });
  try {
    // Perfil kids: nunca busca canais/eventos e só devolve títulos confirmados até 12 anos.
    if (await isKidsSession()) {
      const tmdb = await searchMulti(q).catch(() => []);
      const candidates = tmdb.filter((t) => isKidsSafeListItem(t)).slice(0, 24);
      const checked = await Promise.all(
        candidates.map(async (t) => {
          const kind = t.media_type === "movie" ? "filme" : "serie";
          const details = await getDetails(kind, String(t.id)).catch(() => null);
          return isKidsSafe(details, kind) ? toTitle(t) : null;
        })
      );
      const titles = checked.filter((t): t is TitleHit => t !== null).slice(0, limit);
      return NextResponse.json(
        { ok: true, data: { channels: [], events: [], titles } },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const [sf, tmdb] = await Promise.all([
      search(q, limit).catch(() => ({ channels: [], events: [], meta: undefined })),
      searchMulti(q).catch(() => []),
    ]);
    // Links de player (canais/eventos) só saem para quem pode assistir.
    const canPlay = await canWatchNow();
    const channels = canPlay ? sf.channels : stripKeys(sf.channels, ["embed_url"]);
    const events = canPlay ? sf.events : stripKeys(sf.events, ["play_event_url", "play_event_direct_url", "page_url", "embed_url", "embeds"]);
    const titles = (tmdb || []).slice(0, limit).map(toTitle);
    return NextResponse.json(
      { ok: true, data: { ...sf, channels, events, titles } },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (e: unknown) {
    logServerError("superflix/search", e);
    return NextResponse.json(
      { ok: false, error: "Não foi possível buscar agora. Tente novamente.", data: { channels: [], events: [], titles: [] } },
      { status: 502 }
    );
  }
}
