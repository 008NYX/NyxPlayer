export interface WatchProvider {
  id: number;
  name: string;
  short: string;
  color: string; // tailwind-safe hex for inline style
  logo?: string; // optional TMDB logo path
}

export const PROVIDERS: WatchProvider[] = [
  { id: 8, name: 'Netflix', short: 'N', color: '#E50914' },
  { id: 119, name: 'Prime Video', short: 'prime', color: '#00A8E1' },
  { id: 1899, name: 'HBO Max', short: 'HBO', color: '#7B2ABF' },
  { id: 307, name: 'Globoplay', short: 'G', color: '#FB0334' },
  { id: 337, name: 'Disney+', short: 'D+', color: '#113CCF' },
  { id: 2, name: 'Apple TV+', short: 'tv+', color: '#4B5563' },
  { id: 531, name: 'Paramount+', short: 'P+', color: '#0064FF' },
  { id: 283, name: 'Crunchyroll', short: 'Cr', color: '#F47521' },
  { id: 11, name: 'MUBI', short: 'M', color: '#2340A8' },
];

export function providerById(id: number) {
  return PROVIDERS.find((p) => p.id === id) || null;
}