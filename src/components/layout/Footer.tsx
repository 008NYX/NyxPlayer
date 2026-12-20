"use client";
import Link from "next/link";
import { site } from "@/config/site";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useProfile } from "@/components/profile/ProfileProvider";

export function Footer() {
  const { active } = useProfile();
  const isKids = active?.kind === 'kids';
  const nav = isKids ? site.nav.filter((n) => n.label !== 'Canais' && n.label !== 'Doramas') : site.nav;

  return (
    <footer className="relative mt-16 border-t border-line bg-bg-soft">
      <div className="container-app py-12 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="mb-4 flex items-center">
            <BrandLogo className="h-11" />
          </div>
          <p className="max-w-sm text-[13px] leading-relaxed text-text-muted">
            {isKids
              ? 'Perfil infantil: catálogo selecionado apenas com títulos até 12 anos.'
              : site.description}
          </p>
        </div>

        <div className="md:col-span-3">
          <h4 className="eyebrow mb-4">Conteúdo</h4>
          <ul className="space-y-2.5 text-[13px] text-text-muted">
            {nav.map(n => (
              <li key={n.href}>
                <Link href={n.href} className="transition-colors hover:text-text">{n.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-4">
          <h4 className="eyebrow mb-4">Recursos</h4>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13px] text-text-muted">
            {!isKids && (
              <li><Link href="/calendario" className="transition-colors hover:text-text">Calendário</Link></li>
            )}
            <li><Link href="/configuracoes" className="transition-colors hover:text-text">Configurações</Link></li>
            <li>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event('nyx-support:open'))}
                className="transition-colors hover:text-text"
              >
                Suporte
              </button>
            </li>
            <li><Link href={isKids ? '/perfis' : '/login'} className="transition-colors hover:text-text">{isKids ? 'Trocar perfil' : 'Minha conta'}</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-app flex flex-col gap-3 py-5 text-[11px] text-text-dim sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {site.name}. Todos os direitos reservados.</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/termos" className="transition-colors hover:text-text">Termos de Uso</Link>
            <Link href="/privacidade" className="transition-colors hover:text-text">Política de Privacidade</Link>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Serviço disponível
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
