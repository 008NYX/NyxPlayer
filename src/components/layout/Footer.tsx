import Link from "next/link";
import { site } from "@/config/site";

export function Footer() {
  return (
    <footer className="relative mt-20 border-t border-white/[0.06] bg-[#06070b]">
      <div className="container-app py-12 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="flex items-center gap-2.5 mb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/favicon.svg" alt="NyxPlayer" width={32} height={32} className="h-8 w-8 rounded-[10px]" />
            <span className="font-display text-lg font-extrabold tracking-[-0.03em] text-white">
              Nyx<span className="text-brand-light">Player</span>
            </span>
          </div>
          <p className="max-w-sm text-[13px] leading-relaxed text-text-muted">{site.description}</p>
        </div>

        <div className="md:col-span-3">
          <h4 className="eyebrow mb-4">Conteúdo</h4>
          <ul className="space-y-2.5 text-[13px] text-text-muted">
            {site.nav.map(n => (
              <li key={n.href}>
                <Link href={n.href} className="transition-colors hover:text-white">{n.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-4">
          <h4 className="eyebrow mb-4">Recursos</h4>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13px] text-text-muted">
            <li><Link href="/calendario" className="transition-colors hover:text-white">Calendário</Link></li>
            <li><Link href="/provedores" className="transition-colors hover:text-white">Provedores</Link></li>
            <li><Link href="/configuracoes" className="transition-colors hover:text-white">Configurações</Link></li>
            <li><Link href="/login" className="transition-colors hover:text-white">Minha conta</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/[0.05]">
        <div className="container-app flex flex-col gap-2 py-5 text-[11px] text-text-dim sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} {site.name}. Todos os direitos reservados.</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Serviço disponível
          </span>
        </div>
      </div>
    </footer>
  );
}
