import { NextResponse } from "next/server";
import { search } from "@/services/superflix";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const limit = Number(searchParams.get("limit") || "20");
  if (!q) return NextResponse.json({ ok: true, data: { channels: [], events: [] } });
  try {
    const data = await search(q, limit);
    return NextResponse.json({ ok: true, data });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erro na busca";
    return NextResponse.json({ ok: false, error: msg, data: { channels: [], events: [] } }, { status: 502 });
  }
}
