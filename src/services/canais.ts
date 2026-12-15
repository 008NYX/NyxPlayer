// Canais ao vivo pelo player rdcanais.pro (API pública do Rei dos Canais).
// O embed toca dentro de iframe com sandbox, sem redirecionar a página do site.
import { Channel, ChannelCategory } from '@/types';

const BASE = (process.env.CANAIS_API_BASE || 'https://api.reidoscanais.love').replace(/\/+$/, '');

interface RawEmbed {
  embed_url?: string;
}

interface RawChannel {
  id?: string;
  name?: string;
  logo_url?: string;
  category?: string;
  embeds?: RawEmbed[];
}

async function fetchAll(): Promise<RawChannel[]> {
  const res = await fetch(`${BASE}/channels`, {
    headers: { 'User-Agent': 'NyxPlayer/1.0', Accept: 'application/json' },
    next: { revalidate: 600 },
  });
  if (!res.ok) throw new Error(`Canais indisponíveis (${res.status})`);
  const json = (await res.json()) as { data?: RawChannel[] };
  return Array.isArray(json?.data) ? json.data : [];
}

// Prefere o player rdcanais.pro. Se não houver, usa o primeiro embed válido.
function pickEmbed(embeds?: RawEmbed[]): string | undefined {
  const urls = (embeds || []).map((e) => e.embed_url).filter((u): u is string => !!u);
  return urls.find((u) => u.includes('rdcanais.pro')) || urls[0];
}

export async function getChannels(params: { q?: string; genre?: string; limit?: number } = {}): Promise<Channel[]> {
  const all = await fetchAll();
  let list: Channel[] = all
    .filter((c) => c.id && pickEmbed(c.embeds))
    .map((c) => ({
      id: String(c.id),
      name: c.name || String(c.id),
      logo_url: c.logo_url,
      category: c.category || undefined,
      embed_url: pickEmbed(c.embeds),
    }));

  if (params.q) {
    const q = params.q.toLowerCase();
    list = list.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
  }
  if (params.genre) {
    const g = params.genre.toLowerCase();
    list = list.filter((c) => (c.category || '').toLowerCase() === g || (c.category || '').toLowerCase().includes(g));
  }
  return list;
}

export async function getChannelCategories(): Promise<ChannelCategory[]> {
  const all = await fetchAll();
  const names = new Set<string>();
  for (const c of all) {
    if (c.category) names.add(c.category);
  }
  return Array.from(names)
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    .map((name) => ({ id: name, name }));
}
