import { NextRequest, NextResponse } from "next/server";
import { discoverByProvider } from "@/services/tmdb";
import { isKidsSession } from "@/lib/kidsServer";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const provider = Number(searchParams.get("provider") || "0");
  const kind = (searchParams.get("kind") || "all").toLowerCase();
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  if (!provider) return NextResponse.json({ ok: false, error: "provider ausente" }, { status: 400 });
  try {
    if (await isKidsSession()) {
      return NextResponse.json(
        { ok: false, code: "KIDS_BLOCKED", error: "Disponível apenas para perfis de adultos.", data: [] },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    if (kind === "all") {
      const [movies, tv] = await Promise.all([
        discoverByProvider("filme", provider, page),
        discoverByProvider("serie", provider, page),
      ]);
      const tagged = [
        ...movies.map((m) => ({ ...m, _kind: "filme" as const })),
        ...tv.map((m) => ({ ...m, _kind: "serie" as const })),
      ].sort((a, b) => {
        const ap = (a as { popularity?: number; vote_average?: number }).popularity ?? (a as { vote_average?: number }).vote_average ?? 0;
        const bp = (b as { popularity?: number; vote_average?: number }).popularity ?? (b as { vote_average?: number }).vote_average ?? 0;
        return bp - ap;
      });
      return NextResponse.json({ ok: true, data: tagged }, { headers: { "Cache-Control": "s-maxage=900, stale-while-revalidate=1800" } });
    }
    const mappedKind = kind === "movie" ? "filme" : kind === "tv" ? "serie" : kind;
    const data = await discoverByProvider(mappedKind, provider, page);
    return NextResponse.json({ ok: true, data: data.map((m) => ({ ...m, _kind: mappedKind })) }, { headers: { "Cache-Control": "s-maxage=900, stale-while-revalidate=1800" } });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro no discover";
    return NextResponse.json({ ok: false, error: msg, data: [] }, { status: 502 });
  }
}