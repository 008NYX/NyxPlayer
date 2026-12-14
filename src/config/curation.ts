import type { MediaKind } from '@/types';

// Curadoria do NyxPlayer. Edite esta lista para mudar o que aparece na home.
// kind: 'filme' | 'serie' | 'anime' | 'dorama' — id: número do TMDB.

export interface CuratedItem {
  kind: MediaKind;
  id: string;
}

export interface CuratedList {
  id: string;
  title: string;
  note: string; // uma linha, escrita por você
  items: CuratedItem[];
}

// Títulos com áudio dublado em português confirmado por você.
// Aparecem com o selo "Dublado" e entram no filtro "Só dublados".
export const dubbed: CuratedItem[] = [
  { kind: 'filme', id: '299534' }, // Vingadores: Ultimato
  { kind: 'filme', id: '299536' }, // Vingadores: Guerra Infinita
  { kind: 'filme', id: '634649' }, // Homem-Aranha: Sem Volta para Casa
  { kind: 'filme', id: '1726' }, // Homem de Ferro
  { kind: 'filme', id: '155' }, // Batman: O Cavaleiro das Trevas
  { kind: 'filme', id: '27205' }, // A Origem
  { kind: 'filme', id: '550' }, // Clube da Luta
  { kind: 'filme', id: '603' }, // Matrix
  { kind: 'serie', id: '1399' }, // Game of Thrones
  { kind: 'serie', id: '1396' }, // Breaking Bad
  { kind: 'serie', id: '66732' }, // Stranger Things
  { kind: 'serie', id: '94605' }, // Arcane
  { kind: 'anime', id: '85937' }, // Demon Slayer
  { kind: 'anime', id: '95479' }, // Jujutsu Kaisen
];

export const curatedLists: CuratedList[] = [
  {
    id: 'acao-dublada',
    title: 'Ação dublada para hoje',
    note: 'Franchias grandes, todas com áudio em português.',
    items: [
      { kind: 'filme', id: '299534' },
      { kind: 'filme', id: '299536' },
      { kind: 'filme', id: '634649' },
      { kind: 'filme', id: '1726' },
      { kind: 'filme', id: '603' },
    ],
  },
  {
    id: 'maratona-serie',
    title: 'Maratona de fim de semana',
    note: 'Séries para ver episódio após episódio.',
    items: [
      { kind: 'serie', id: '1399' },
      { kind: 'serie', id: '1396' },
      { kind: 'serie', id: '66732' },
      { kind: 'serie', id: '94605' },
    ],
  },
  {
    id: 'anime-pt',
    title: 'Anime com dublagem',
    note: 'Para quem não quer ler legenda.',
    items: [
      { kind: 'anime', id: '85937' },
      { kind: 'anime', id: '95479' },
    ],
  },
];
