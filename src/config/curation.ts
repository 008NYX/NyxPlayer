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
    id: 'maratona-serie',
    title: 'Maratona de fim de semana',
    note: 'Séries para ver episódio após episódio.',
    items: [
      { kind: 'serie', id: '1399' }, // Game of Thrones
      { kind: 'serie', id: '1396' }, // Breaking Bad
      { kind: 'serie', id: '66732' }, // Stranger Things
      { kind: 'serie', id: '94605' }, // Arcane
      { kind: 'serie', id: '60625' }, // Rick and Morty
      { kind: 'serie', id: '82856' }, // The Mandalorian
      { kind: 'serie', id: '94997' }, // House of the Dragon
      { kind: 'serie', id: '71446' }, // La Casa de Papel
      { kind: 'serie', id: '1402' }, // The Walking Dead
      { kind: 'serie', id: '1416' }, // Grey's Anatomy
      { kind: 'serie', id: '1622' }, // Supernatural
      { kind: 'serie', id: '48866' }, // The 100
      { kind: 'serie', id: '60059' }, // Better Call Saul
      { kind: 'serie', id: '60735' }, // The Flash
      { kind: 'serie', id: '63174' }, // Lucifer
      { kind: 'serie', id: '70523' }, // Dark
      { kind: 'serie', id: '71912' }, // The Witcher
      { kind: 'serie', id: '76479' }, // The Boys
      { kind: 'serie', id: '93405' }, // Round 6
      { kind: 'serie', id: '100088' }, // The Last of Us
    ],
  },
];
