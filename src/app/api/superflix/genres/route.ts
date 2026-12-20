import { NextResponse } from "next/server";
import { getGenres } from "@/services/content";
import { isKidsSession } from "@/lib/kidsServer";
import type { MediaKind } from "@/types";
import { logServerError } from "@/lib/apiError";

export const dynamic = "force-dynamic";

const KINDS: MediaKind[] = ["filme", "serie", "anime", "dorama"];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const raw = (searchParams.get("kind") || searchParams.get("category") || "filme").toLowerCase();
  const kind: MediaKind = (KINDS as string[]).includes(raw) ? (raw as MediaKind) : "filme";
  try {
    if (await isKidsSession()) {
      return NextResponse.json(
        { ok: false, code: "KIDS_BLOCKED", error: "Disponível apenas para perfis de adultos.", data: [] },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    const data = await getGenres(kind);
    return NextResponse.json(
      { ok: true, data },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (e: unknown) {
    logServerError("superflix/genres", e);
    return NextResponse.json(
      { ok: false, error: "Não foi possível carregar os gêneros agora.", data: [] },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
