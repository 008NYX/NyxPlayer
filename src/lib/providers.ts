export interface WatchProvider {
  id: number;
  name: string;
  short: string;
  color: string; // tailwind-safe hex for inline style
  logo: string; // local SVG in /public/providers
  logoScale?: number; // compensação visual para SVGs com muito espaço vazio
}

export const PROVIDERS: WatchProvider[] = [
  { id: 8, name: 'Netflix', short: 'N', color: '#E50914', logo: '/providers/netflix.svg' },
  { id: 119, name: 'Prime Video', short: 'prime', color: '#00A8E1', logo: '/providers/prime-video.svg', logoScale: 1.5 },
  { id: 1899, name: 'HBO Max', short: 'HBO', color: '#7B2ABF', logo: '/providers/hbo-max.svg' },
  { id: 307, name: 'Globoplay', short: 'G', color: '#FB0334', logo: '/providers/globoplay.svg' },
  { id: 337, name: 'Disney+', short: 'D+', color: '#113CCF', logo: '/providers/disney-plus.svg' },
  { id: 2, name: 'Apple TV+', short: 'tv+', color: '#4B5563', logo: '/providers/apple-tv.svg' },
  { id: 531, name: 'Paramount+', short: 'P+', color: '#0064FF', logo: '/providers/paramount-plus.svg' },
  { id: 283, name: 'Crunchyroll', short: 'Cr', color: '#F47521', logo: '/providers/crunchyroll.svg' },
  { id: 11, name: 'MUBI', short: 'M', color: '#2340A8', logo: '/providers/mubi.svg' },
];

export function providerById(id: number) {
  return PROVIDERS.find((p) => p.id === id) || null;
}