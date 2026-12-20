/** @type {import('next').NextConfig} */

// Cabeçalhos de segurança aplicados a todas as respostas do site.
// - CSP: bloqueia script/estilo/conexão de origem desconhecida e impede o site de
//   ser embutido em outro domínio (frame-ancestors 'self').
// - O player roda em iframe de terceiros: frame-src lista apenas os provedores usados.
const PLAYER_FRAMES = [
  'https://bingeapi.st',
  'https://bingeapi.com',
  'https://rdcanais.pro',
  'https://embedzaum.st',
  'https://superflixapi.boats',
  'https://streambetter.me',
];

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https:",
  `frame-src 'self' ${PLAYER_FRAMES.join(' ')}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  'upgrade-insecure-requests',
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: CSP },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'image.tmdb.org' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
  experimental: { optimizePackageImports: ['lucide-react'] },
  serverExternalPackages: ['mongodb'],
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // As APIs são dinâmicas e dependem de sessão/perfil: nunca devem ir para CDN nem cache de terceiros.
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'CDN-Cache-Control', value: 'no-store' },
          { key: 'Vercel-CDN-Cache-Control', value: 'no-store' },
        ],
      },
    ];
  },
};
export default nextConfig;
