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
  { id: 307, name: 'Globoplay', short: 'gplay', color: '#FB0334' },
  { id: 1899, name: 'HBO Max', short: 'HBO', color: '#7B2ABF' },
];

export function providerById(id: number) {
  return PROVIDERS.find((p) => p.id === id) || null;
}