import { NextRequest, NextResponse } from "next/server";
import { getDetails, getTrending } from "@/services/tmdb";
import { getCalendar } from "@/services/content";
import { isKidsSafe, isKidsSafeListItem } from "@/lib/kids";
import { isKidsSession } from "@/lib/kidsServer";
import { CalendarItem, MediaKind, TmdbDetails } from "@/types";
import { logServerError } from "@/lib/apiError";

export const dynamic = "force-dynamic";

function calKind(kind: MediaKind, type: CalendarItem["type"]) {
  const v = String(type || "").toLowerCase();
  if (kind === "filme") return v === "movie" || v === "1" || v === "filme";
  return v === "tv" || v === "2" || v === "serie" || v === "seriado" || v === "anime" || v === "dorama";
}

function fromCalendar(item: CalendarItem, kind: MediaKind): TmdbDetails {
  const title = item.title || item.name || `${kind === "filme" ? "Filme" : "Título"} ${item.tmdb_id || ""}`.trim();
  const poster = item.poster || null;
  const backdrop = item.backdrop || poster;
  return {
    id: Number(item.tmdb_id) || 0,
    title: kind === "filme" ? title : undefined,
    name: kind !== "filme" ? title : undefined,
    poster_path: poster || undefined,
    backdrop_path: backdrop || undefined,
    overview: "Detalhes indisponíveis no momento. A reprodução segue disponível pelo player.",
    release_date: kind === "filme" ? (item.air_date || item.date || undefined) : undefined,
    first_air_date: kind !== "filme" ? (item.air_date || item.date || undefined) : undefined,
    genres: [],
  };
}

async function fallbackFromCalendar(kind: MediaKind, id: string): Promise<TmdbDetails | null> {
  try {
    const cal = await getCalendar();
    const found = cal.find((x) => String(x.tmdb_id) === String(id) && calKind(kind, x.type));
    return found ? fromCalendar(found, kind) : null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const kind = (searchParams.get("kind") || "filme") as MediaKind;
  const id = searchParams.get("id") || "";
  const trending = searchParams.get("trending");

  try {
    const kids = await isKidsSession();
    const kidsBlocked = () =>
      NextResponse.json(
        { ok: false, code: "KIDS_BLOCKED", error: "Este título não está disponível no perfil Kids." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );

    if (trending) {
      const t = kind === "filme" ? "movie" : "tv";
      const data = await getTrending(t);
      const filtered = kids ? data.filter((d) => isKidsSafeListItem(d)) : data;
      return NextResponse.json({ ok: true, data: filtered }, { headers: { "Cache-Control": "no-store" } });
    }

    if (!id) return NextResponse.json({ ok: false, error: "id obrigatório" }, { status: 400 });
    // Perfil kids não tem a seção de doramas.
    if (kids && kind === "dorama") return kidsBlocked();

    const data = await getDetails(kind, id);
    if (data) {
      if (kids && !isKidsSafe(data, kind)) return kidsBlocked();
      return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } });
    }

    // Sem dados do TMDB não dá para confirmar a classificação: no perfil kids, bloqueia.
    if (kids) return kidsBlocked();

    const cal = await fallbackFromCalendar(kind, id);
    if (cal) return NextResponse.json({ ok: true, data: cal, source: "calendar" }, { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } });

    const label = kind === "filme" ? "Filme" : kind === "serie" ? "Série" : kind === "anime" ? "Anime" : "Dorama";
    const minimal: TmdbDetails = {
      id: Number(id) || 0,
      title: kind === "filme" ? `${label} ${id}` : undefined,
      name: kind !== "filme" ? `${label} ${id}` : undefined,
      overview: "Detalhes indisponíveis no momento. A reprodução segue disponível pelo player.",
      genres: [],
    };
    // never cache a bare fallback - it would lock the UI into "Filme #id" without poster
    return NextResponse.json({ ok: true, data: minimal, source: "fallback" }, { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } });
  } catch (e: unknown) {
    logServerError("tmdb/details", e);
    return NextResponse.json({ ok: false, error: "Não foi possível carregar os detalhes agora." }, { status: 502 });
  }
}
