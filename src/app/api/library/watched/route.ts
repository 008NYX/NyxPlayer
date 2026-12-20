import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getActiveProfileId, getSessionAccount } from '@/lib/authServer';
import { libraryOwnerKey, readWatched, toggleWatched } from '@/lib/library';
import { logServerError } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

const schema = z.object({
  kind: z.enum(['filme', 'serie', 'anime', 'dorama']),
  id: z.string().min(1).max(20),
  season: z.number().int().min(0).max(200).optional(),
  episode: z.number().int().min(0).max(5000).optional(),
});

async function ownerKeyFor(accountId: string): Promise<string> {
  const profileId = await getActiveProfileId(accountId);
  return libraryOwnerKey(accountId, profileId);
}

export async function GET() {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  try {
    return NextResponse.json({ ok: true, data: await readWatched(await ownerKeyFor(account.id)) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    logServerError('library:watched:get', e);
    return NextResponse.json({ ok: false, error: 'Não foi possível carregar sua lista agora.' }, { status: 503 });
  }
}

// Marca ou desmarca "já assisti".
export async function POST(req: NextRequest) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
  try {
    const watched = await toggleWatched(await ownerKeyFor(account.id), { ...parsed.data, watchedAt: Date.now() });
    return NextResponse.json({ ok: true, data: { watched } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    logServerError('library:watched:post', e);
    return NextResponse.json({ ok: false, error: 'Não foi possível atualizar sua lista agora.' }, { status: 503 });
  }
}
