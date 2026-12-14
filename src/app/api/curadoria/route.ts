import { NextResponse } from 'next/server';
import { curatedLists, dubbed } from '@/config/curation';

export const dynamic = 'force-dynamic';

// Listas do editor e títulos dublados. Público: é a vitrine do site.
export async function GET() {
  return NextResponse.json(
    { ok: true, data: { lists: curatedLists, dubbed } },
    { headers: { 'Cache-Control': 's-maxage=600, stale-while-revalidate=1800' } }
  );
}
