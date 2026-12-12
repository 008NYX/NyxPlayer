export const site = {
  name: 'NyxPlayer',
  tagline: 'Seu universo de entretenimento',
  description: 'Filmes, séries, animes, doramas, canais ao vivo e eventos esportivos em uma experiência moderna e rápida.',
  baseUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  superflixBase: 'https://superflixapi.boats',
  tmdbImage: 'https://image.tmdb.org/t/p',
  nav: [
    { label: 'Início', href: '/' },
    { label: 'Filmes', href: '/filmes' },
    { label: 'Séries', href: '/series' },
    { label: 'Animes', href: '/animes' },
    { label: 'Doramas', href: '/doramas' },
    { label: 'Canais', href: '/canais' },
    { label: 'Eventos', href: '/eventos' },
    { label: 'Guia TV', href: '/guia' },
  ],
} as const;

export type NavItem = (typeof site.nav)[number];
