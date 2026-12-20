import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { clientIp } from '@/lib/rateLimit';
import { rateLimitPersistent } from '@/lib/persistentRateLimit';
import { SUPPORT_REFUSAL, SUPPORT_SYSTEM_PROMPT } from '@/lib/supportPrompt';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 30;

const NVIDIA_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const DEFAULT_MODEL = 'qwen/qwen4-35b-a3b';
const MAX_HISTORY = 8;
const MAX_MESSAGE_CHARS = 700;

const schema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
      })
    )
    .min(1)
    .max(10),
});

// Padrões que nunca podem sair do suporte: segredos, infraestrutura interna ou links.
const FORBIDDEN_OUTPUT =
  /nvapi-[A-Za-z0-9_-]+|NVIDIA_API_KEY|NVIDIA_MODEL|TMDB_API_KEY|MONGODB_URI|AUTH_SECRET|ADMIN_PASSWORD|BINGEAPI|bingeapi|binge\.(st|com)|superflixapi|superflix|streambetter|rdcanais|reidoscanais|embedzaum|rdembed|integrate\.api|process\.env|\bnvidia\b|\bqwen\b|\bnim\b/i;

function fail(error: string, status: number, code?: string, retryAfter?: number) {
  return NextResponse.json(
    { ok: false, ...(code ? { code } : {}), error },
    {
      status,
      headers: {
        'Cache-Control': 'no-store',
        ...(retryAfter ? { 'Retry-After': String(retryAfter) } : {}),
      },
    }
  );
}

function cleanReply(raw: string): string {
  let text = raw.replace(/\r\n/g, '\n').replace(/\u0000/g, '').trim();
  if (FORBIDDEN_OUTPUT.test(text)) return SUPPORT_REFUSAL;
  text = text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\[([^\]]+)\]\((?:https?:\/\/[^)]+)\)/g, '$1')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\*\*\*(.*?)\*\*\*/g, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (text.length > 1800) text = `${text.slice(0, 1800).replace(/\s+\S*$/, '')}…`;
  return text;
}

export async function POST(req: NextRequest) {
  // Só o próprio site pode chamar (pedidos de outros domínios são recusados).
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin) {
    try {
      if (new URL(origin).host !== host) return fail('Origem não permitida.', 403);
    } catch {
      return fail('Origem não permitida.', 403);
    }
  }

  const ip = clientIp(req) || 'desconhecido';
  const perMinute = await rateLimitPersistent(`support:min:${ip}`, 10, 60_000);
  if (!perMinute.ok) {
    return fail('Muitas perguntas em pouco tempo. Aguarde um instante.', 429, 'rate_limited', perMinute.retryAfter);
  }
  const perDay = await rateLimitPersistent(`support:day:${ip}`, 200, 24 * 60 * 60_000);
  if (!perDay.ok) {
    return fail('Limite de perguntas de hoje atingido. Fale com o suporte no WhatsApp.', 429, 'rate_limited', perDay.retryAfter);
  }
  // Teto global protege o custo da IA mesmo com muitos IPs diferentes.
  const globalMinute = await rateLimitPersistent('support:global:min', 60, 60_000);
  if (!globalMinute.ok) {
    return fail('Suporte temporariamente indisponível. Tente novamente em instantes ou fale com o suporte no WhatsApp.', 429, 'rate_limited', globalMinute.retryAfter);
  }
  const globalDay = await rateLimitPersistent('support:global:day', 1500, 24 * 60 * 60_000);
  if (!globalDay.ok) {
    return fail('Suporte temporariamente indisponível. Fale com o suporte no WhatsApp.', 429, 'rate_limited', globalDay.retryAfter);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail('Pedido inválido.', 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return fail('Mensagem inválida.', 400);

  const incoming = parsed.data.messages;
  if (incoming[incoming.length - 1].role !== 'user') return fail('Pedido inválido.', 400);
  const totalChars = incoming.reduce((sum, m) => sum + m.content.length, 0);
  if (totalChars > 4000) return fail('Conversa muito longa. Inicie uma nova conversa.', 413);

  const history = incoming.slice(-MAX_HISTORY).map((m) => ({
    role: m.role,
    content: m.content.replace(/\u0000/g, '').trim(),
  }));

  const apiKey = (process.env.NVIDIA_API_KEY || process.env.NVIDIA_NIM_API_KEY || '').trim();
  if (!apiKey) {
    console.error('[support] chave da IA não configurada no ambiente');
    return fail('Suporte indisponível no momento. Fale com o suporte no WhatsApp.', 503, 'support_unavailable');
  }
  const model = (process.env.NVIDIA_MODEL || DEFAULT_MODEL).trim();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const upstream = await fetch(NVIDIA_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: SUPPORT_SYSTEM_PROMPT }, ...history],
        temperature: 0.2,
        top_p: 0.7,
        max_tokens: 450,
        stream: false,
      }),
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!upstream.ok) {
      console.error('[support] IA respondeu com status', upstream.status);
      return fail('Não consegui responder agora. Tente novamente ou fale com o suporte no WhatsApp.', 502, 'upstream_error');
    }

    const json = (await upstream.json().catch(() => null)) as
      | { choices?: { message?: { content?: unknown } }[] }
      | null;
    const raw = json?.choices?.[0]?.message?.content;
    if (typeof raw !== 'string' || !raw.trim()) {
      console.error('[support] IA retornou resposta vazia');
      return fail('Não consegui responder agora. Tente novamente ou fale com o suporte no WhatsApp.', 502, 'upstream_error');
    }

    const reply = cleanReply(raw);
    if (!reply) return fail('Não consegui responder agora. Tente novamente.', 502, 'upstream_error');

    return NextResponse.json({ ok: true, data: { reply } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e: unknown) {
    const aborted = e instanceof Error && (e.name === 'AbortError' || e.name === 'TimeoutError');
    console.error('[support] falha ao consultar IA:', aborted ? 'timeout' : 'erro de rede');
    return fail(
      aborted
        ? 'A resposta demorou demais. Tente novamente.'
        : 'Não consegui responder agora. Tente novamente ou fale com o suporte no WhatsApp.',
      aborted ? 504 : 502,
      aborted ? 'timeout' : 'upstream_error'
    );
  } finally {
    clearTimeout(timer);
  }
}
