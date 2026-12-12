export interface XmltvChannel { id: string; name: string; icon?: string; }
export interface XmltvProgramme { channel: string; start: string; stop?: string; title: string; desc?: string; category?: string; icon?: string; }

function attr(tag: string, name: string): string {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`, 'i'));
  return m ? decode(m[1]) : '';
}
function tag(block: string, name: string): string {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i'));
  return m ? decode(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')) : '';
}
function decode(s: string) {
  return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&apos;/g,"'");
}
export function parseXmltv(xml: string): { channels: XmltvChannel[]; programmes: XmltvProgramme[] } {
  const channels: XmltvChannel[] = [];
  const programmes: XmltvProgramme[] = [];
  const chRe = /<channel\b([^>]*)>([\s\S]*?)<\/channel>/gi;
  let m: RegExpExecArray | null;
  while ((m = chRe.exec(xml))) {
    const id = attr(m[1], 'id') || attr(m[0], 'id');
    const name = tag(m[2], 'display-name') || id;
    const iconMatch = m[2].match(/<icon[^>]*src="([^"]*)"/i);
    channels.push({ id, name, icon: iconMatch ? decode(iconMatch[1]) : undefined });
  }
  const prRe = /<programme\b([^>]*)>([\s\S]*?)<\/programme>/gi;
  while ((m = prRe.exec(xml))) {
    const attrs = m[1];
    programmes.push({
      channel: attr(attrs, 'channel'),
      start: attr(attrs, 'start'),
      stop: attr(attrs, 'stop') || undefined,
      title: tag(m[2], 'title') || 'Sem título',
      desc: tag(m[2], 'desc') || undefined,
      category: tag(m[2], 'category') || undefined,
      icon: (() => { const im = m![2].match(/<icon[^>]*src="([^"]*)"/i); return im ? decode(im[1]) : undefined; })(),
    });
  }
  return { channels, programmes };
}

export function parseXmltvDate(s?: string): Date | null {
  if (!s) return null;
  // format: YYYYMMDDHHmmss +ZZZZ
  const m = s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\s*([+-]\d{4})?/);
  if (!m) return null;
  const [, Y, Mo, D, H, Mi, S, tz] = m;
  const iso = `${Y}-${Mo}-${D}T${H}:${Mi}:${S}${tz ? tz.slice(0,3)+':'+tz.slice(3) : 'Z'}`;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}
