import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getActiveProfileId, getSessionAccount } from '@/lib/authServer';
import { libraryOwnerKey, readProgress, removeProgress, saveProgress } from '@/lib/library';
import { logServerError } from '@/lib/apiError';

export const dynamic = 'force-dynamic';

const schema = z.object({
  kind: z.enum(['filme', 'serie', 'anime', 'dorama']),
  id: z.string().min(1).max(20),
  title: z.string().max(200).optional(),
  poster: z.string().max(300).optional(),
  season: z.number().int().min(0).max(200).optional(),
  episode: z.number().int().min(0).max(5000).optional(),
  position: z.number().min(0).max(360000),
  duration: z.number().min(0).max(360000),
});

async function ownerKeyFor(accountId: string): Promise<string> {
  const profileId = await getActiveProfileId(accountId);
  return libraryOwnerKey(accountId, profileId);
}

// Progresso do assinante, guardado no servidor por perfil.
export async function GET() {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  try {
    const data = await readProgress(await ownerKeyFor(account.id));
    return NextResponse.json({ ok: true, data }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    logServerError('library:progress:get', e);
    return NextResponse.json({ ok: false, error: 'Não foi possível carregar seu progresso agora.' }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
  try {
    await saveProgress(await ownerKeyFor(account.id), { ...parsed.data, updatedAt: Date.now() });
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    logServerError('library:progress:post', e);
    return NextResponse.json({ ok: false, error: 'Não foi possível salvar seu progresso agora.' }, { status: 503 });
  }
}

export async function DELETE(req: NextRequest) {
  const account = await getSessionAccount();
  if (!account) return NextResponse.json({ ok: false, error: 'Entre na sua conta.' }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = z
    .object({ kind: z.enum(['filme', 'serie', 'anime', 'dorama']), id: z.string().min(1).max(20) })
    .safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
  try {
    await removeProgress(await ownerKeyFor(account.id), parsed.data.kind, parsed.data.id);
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    logServerError('library:progress:delete', e);
    return NextResponse.json({ ok: false, error: 'Não foi possível atualizar seu progresso agora.' }, { status: 503 });
  }
}
