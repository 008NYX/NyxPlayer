import { NextResponse } from "next/server";
import { parseXmltv } from "@/lib/xmltv";

export const dynamic = "force-dynamic";
const BASE = process.env.SUPERFLIX_BASE || "https://superflixapi.boats";

export async function GET() {
  try {
    const res = await fetch(`${BASE}/lista?category=guia`, {
      headers: { 'User-Agent': 'NyxPlayer/1.0', 'Accept': 'application/xml,text/xml,*/*' },
      next: { revalidate: 1800 },
    });
    if (!res.ok) return NextResponse.json({ ok: false, error: `Guia indisponível (${res.status})` }, { status: 502 });
    const xml = await res.text();
    if (!xml.includes('<tv') && !xml.includes('<programme')) {
      return NextResponse.json({ ok: false, error: 'Resposta XMLTV inesperada' }, { status: 502 });
    }
    const parsed = parseXmltv(xml);
    // limit payload size: keep channels that have programmes, and cap programmes
    const channelIds = new Set(parsed.programmes.map(p => p.channel));
    const channels = parsed.channels.filter(c => channelIds.has(c.id)).slice(0, 120);
    const allowed = new Set(channels.map(c => c.id));
    const programmes = parsed.programmes.filter(p => allowed.has(p.channel)).slice(0, 4000);
    return NextResponse.json({ ok: true, data: { channels, programmes, totalChannels: parsed.channels.length, totalProgrammes: parsed.programmes.length } }, {
      headers: { 'Cache-Control': 's-maxage=1800, stale-while-revalidate=3600' }
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Erro ao carregar guia';
    return NextResponse.json({ ok: false, error: msg }, { status: 502 });
  }
}
