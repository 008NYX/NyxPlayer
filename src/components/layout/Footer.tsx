import Link from "next/link";
import { site } from "@/config/site";
import { isStreambetter } from "@/services/content";

export function Footer() {
  return (
    <footer className="relative mt-20 border-t border-white/[0.07] bg-[#06070b]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      <div className="container-app py-14 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="flex items-center gap-2.5 mb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/favicon.svg" alt="NyxPlayer" width={34} height={34} className="w-[34px] h-[34px] rounded-[11px]" />
            <span className="font-display text-lg font-extrabold tracking-[-0.03em] text-white">Nyx<span className="text-brand-light">Player</span></span>
          </div>
          <p className="max-w-sm text-[13px] leading-relaxed text-text-muted">{site.description}</p>
          <p className="mt-4 max-w-sm text-[11px] leading-relaxed text-text-dim">
            Integração com SuperFlixAPI. Este projeto não hospeda conteúdo; os players são fornecidos pela API pública documentada.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[11px] text-text-muted">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            Sistemas operacionais
          </div>
        </div>

        <div className="md:col-span-3">
          <h4 className="eyebrow mb-4">Navegação</h4>
          <ul className="space-y-2.5 text-[13px] text-text-muted">
            {site.nav.map(n => <li key={n.href}><Link href={n.href} className="transition-colors hover:text-white">{n.label}</Link></li>)}
          </ul>
        </div>

        <div className="md:col-span-4">
          <h4 className="eyebrow mb-4">Recursos</h4>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13px] text-text-muted">
            <li><Link href="/calendario" className="transition-colors hover:text-white">Calendário</Link></li>
            <li><Link href="/guia" className="transition-colors hover:text-white">Guia de programação</Link></li>
            <li><Link href="/filmes" className="transition-colors hover:text-white">Busca</Link></li>
            <li><Link href="/configuracoes" className="transition-colors hover:text-white">Configurações</Link></li>
            <li>
              <a
                href={isStreambetter ? 'https://streambetter.me/docs' : 'https://superflixapi.boats/doc'}
                target="_blank"
                rel="noreferrer noopener"
                className="transition-colors hover:text-white"
              >
                Documentação API
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/[0.06]">
        <div className="container-app flex flex-col gap-2 py-5 text-[11px] text-text-dim sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {site.name}. Projeto de demonstração full-stack.</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-brand" />Conteúdo via SuperFlixAPI</span>
        </div>
      </div>
    </footer>
  );
}
