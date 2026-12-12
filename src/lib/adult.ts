const ADULT_TERMS = [
  'adulto', 'adultos', '+18', '18+', 'xxx', 'porn', 'porno', 'pornô', 'erotic', 'erotico', 'erótico', 'sex', 'sexo', 'sexy', 'hot', 'nsfw', 'hentai', 'playboy', 'sextreme', 'sexhot', 'venus', 'private', 'brazzers', 'redtube', 'onlyfans'
];

function norm(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function isAdultText(...values: (string | undefined | null)[]): boolean {
  const hay = norm(values.filter(Boolean).join(' '));
  return ADULT_TERMS.some((t) => hay.includes(norm(t)));
}

export function isAdultChannel(ch: { name?: string; category?: string; group?: string; title?: string }): boolean {
  return isAdultText(ch.name, ch.category, ch.group, ch.title);
}