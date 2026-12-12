export const site = {
  name: 'NyxPlayer',
  tagline: 'Seu universo de entretenimento',
  description: 'Filmes, séries, animes, doramas, canais ao vivo e eventos esportivos em uma experiência moderna e rápida.',
  baseUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  superflixBase: 'https://superflixapi.boats',
  tmdbImage: 'https://image.tmdb.org/t/p',
  nav: [
    { label: 'Início', href: '/inicio' },
    { label: 'Filmes', href: '/filmes' },
    { label: 'Séries', href: '/series' },
    { label: 'Animes', href: '/animes' },
    { label: 'Doramas', href: '/doramas' },
    { label: 'Provedores', href: '/provedores' },
    { label: 'Canais', href: '/canais' },
    { label: 'Eventos', href: '/eventos' },
    { label: 'Guia TV', href: '/guia' },
  ],
} as const;

export type NavItem = (typeof site.nav)[number];

// Contato de vendas. Troque o número no .env.local (NEXT_PUBLIC_WHATSAPP),
// no formato 55 + DDD + número, sem espaços nem símbolos.
export const contact = {
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || '5511999999999',
  whatsappDisplay: process.env.NEXT_PUBLIC_WHATSAPP_DISPLAY || '+55 (11) 99999-9999',
} as const;

export function whatsappLink(message = 'Olá! Quero contratar o NyxPlayer.') {
  return `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(message)}`;
}

export type Plan = {
  id: string;
  name: string;
  months: number;
  price: string;
  monthly: string;
  discount?: string;
  save?: string;
  badge?: string;
  highlight?: boolean;
  features: string[];
};

export const plans: Plan[] = [
  {
    id: 'mensal',
    name: '1 mês',
    months: 1,
    price: 'R$ 25,00',
    monthly: 'R$ 25,00 por mês',
    features: ['1 tela', 'Catálogo completo', 'Canais ao vivo', 'Suporte no WhatsApp'],
  },
  {
    id: 'bimestral',
    name: '2 meses',
    months: 2,
    price: 'R$ 45,00',
    monthly: 'R$ 22,50 por mês',
    discount: '10% OFF',
    save: 'Economia de R$ 5,00',
    badge: 'Mais vendido',
    highlight: true,
    features: ['1 tela', 'Catálogo completo', 'Canais ao vivo', 'Suporte no WhatsApp'],
  },
  {
    id: 'semestral',
    name: '6 meses',
    months: 6,
    price: 'R$ 120,00',
    monthly: 'R$ 20,00 por mês',
    discount: '20% OFF',
    save: 'Economia de R$ 30,00',
    features: ['Até 2 telas', 'Catálogo completo', 'Canais ao vivo', 'Suporte prioritário'],
  },
  {
    id: 'anual',
    name: '12 meses',
    months: 12,
    price: 'R$ 210,00',
    monthly: 'R$ 17,50 por mês',
    discount: '30% OFF',
    save: 'Economia de R$ 90,00',
    badge: 'Melhor oferta',
    features: ['Até 3 telas', 'Catálogo completo', 'Canais ao vivo', 'Suporte prioritário'],
  },
];
