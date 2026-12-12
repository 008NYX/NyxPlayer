import Link from "next/link";
import { site } from "@/config/site";
import { isStreambetter } from "@/services/content";

export function Footer() {
  return (
    <footer className="border-t border-line bg-[#080a0f] mt-16">
      <div className="container-app py-10 grid gap-8 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/favicon.svg" alt="NyxPlayer" width={32} height={32} className="w-8 h-8 rounded-lg" />
            <span className="text-lg font-bold text-white">Nyx<span className="text-brand-light">Player</span></span>
          </div>
          <p className="text-sm text-text-muted max-w-md leading-relaxed">{site.description}</p>
          <p className="text-xs text-text-dim mt-4">Integração com SuperFlixAPI. Este projeto não hospeda conteúdo; os players são fornecidos pela API pública documentada.</p>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white mb-3">Navegação</h4>
          <ul className="space-y-2 text-sm text-text-muted">
            {site.nav.map(n => <li key={n.href}><Link href={n.href} className="hover:text-white transition">{n.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-semibold text-white mb-3">Recursos</h4>
          <ul className="space-y-2 text-sm text-text-muted">
            <li><Link href="/calendario" className="hover:text-white transition">Calendário</Link></li>
            <li><Link href="/guia" className="hover:text-white transition">Guia de programação</Link></li>
            <li><Link href="/filmes" className="hover:text-white transition">Busca</Link></li>
            <li><Link href="/configuracoes" className="hover:text-white transition">Configurações</Link></li>
            <li>
              <a
                href={isStreambetter ? 'https://streambetter.me/docs' : 'https://superflixapi.boats/doc'}
                target="_blank"
                rel="noreferrer noopener"
                className="hover:text-white transition"
              >
                Documenta\u00e7\u00e3o API
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-app py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-text-dim">
          <span>© {new Date().getFullYear()} {site.name}. Projeto de demonstração full-stack.</span>
          <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500"/>Conteúdo via SuperFlixAPI</span>
        </div>
      </div>
    </footer>
  );
}
