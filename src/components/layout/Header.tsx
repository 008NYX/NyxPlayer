"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, X, Settings, Calendar, Layers, LogIn, UserRound } from "lucide-react";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";
import { SearchDialog } from "@/components/search/SearchDialog";

export function Header() {
  const path = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [logged, setLogged] = useState(false);

  // Só mostra o botão certo: entrar ou minha conta.
  useEffect(() => {
    let alive = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => {
        if (r.status === 401) { if (alive) setLogged(false); return null; }
        if (!r.ok) return null; // erro transitório: mantém o estado atual
        return r.json();
      })
      .then((j) => { if (alive && j) setLogged(Boolean(j?.ok)); })
      .catch(() => {});
    return () => { alive = false; };
  }, [path]);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setOpen(false); }, [path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      <header
        className={cn(
          "fixed top-0 inset-x-0 z-50 transition-all duration-300",
          solid || open
            ? "bg-[#0a0b0f]/92 backdrop-blur-xl border-b border-white/[0.06]"
            : "bg-gradient-to-b from-black/60 to-transparent border-b border-transparent"
        )}
      >
        <div className="container-app h-16 flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-6">
            <Link href="/inicio" className="flex shrink-0 items-center gap-2.5" aria-label="NyxPlayer início">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/favicon.svg" alt="NyxPlayer" width={32} height={32} className="h-8 w-8 rounded-[9px]" />
              <span className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-white">
                Nyx<span className="text-brand-light">Player</span>
              </span>
            </Link>

            <nav className="hidden min-w-0 lg:flex items-center gap-1" aria-label="Principal">
              {site.nav.map(n => {
                const isActive = active(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "shrink-0 px-3 py-1.5 text-[13px] font-medium rounded-full whitespace-nowrap transition-colors duration-200",
                      isActive ? "bg-white/[0.09] text-white" : "text-text-muted hover:text-white"
                    )}
                  >
                    {n.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden md:inline-flex items-center gap-2 h-9 pl-3 pr-2 rounded-full bg-white/[0.05] border border-white/[0.08] text-text-muted hover:text-white hover:bg-white/[0.09] hover:border-white/15 transition-colors duration-200 text-[13px]"
              aria-label="Pesquisar"
            >
              <Search size={15} />
              <span className="hidden xl:inline">Buscar</span>
              <kbd className="hidden xl:inline-flex items-center rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-text-dim">Ctrl K</kbd>
            </button>
            <button onClick={() => setSearchOpen(true)} className="md:hidden btn-icon !h-9 !w-9" aria-label="Pesquisar"><Search size={17} /></button>

            {logged ? (
              <Link
                href="/configuracoes"
                className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full bg-white/[0.05] border border-white/[0.08] text-text-muted hover:text-white hover:bg-white/[0.09] transition-colors text-[13px]"
                aria-label="Minha conta"
              >
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand/20 text-brand-light"><UserRound size={14} /></span>
                <span className="hidden sm:inline">Minha conta</span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-brand text-white text-[13px] font-semibold hover:bg-[#f2124f] transition-colors"
                aria-label="Entrar"
              >
                <LogIn size={15} /> <span className="hidden sm:inline">Entrar</span>
              </Link>
            )}

            <button className="lg:hidden btn-icon !h-9 !w-9" onClick={() => setOpen(v => !v)} aria-label="Menu" aria-expanded={open}>
              {open ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-white/[0.06] bg-[#08090e]/96 backdrop-blur-2xl animate-slideDown">
            <nav className="container-app py-4 grid grid-cols-2 gap-1.5" aria-label="Menu móvel">
              {site.nav.map(n => {
                const isActive = active(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={cn(
                      "px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                      isActive ? "bg-white/[0.09] text-white" : "text-text-muted hover:bg-white/5 hover:text-white"
                    )}
                  >
                    {n.label}
                  </Link>
                );
              })}
              <Link href="/calendario" className="px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 text-text-muted hover:bg-white/5 hover:text-white transition-colors">
                <Calendar size={15} className="text-text-dim" /> Calendário
              </Link>
              <Link href="/provedores" className="px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 text-text-muted hover:bg-white/5 hover:text-white transition-colors">
                <Layers size={15} className="text-text-dim" /> Provedores
              </Link>
              <Link href="/configuracoes" className="px-3 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 text-text-muted hover:bg-white/5 hover:text-white transition-colors">
                <Settings size={15} className="text-text-dim" /> Configurações
              </Link>
            </nav>
          </div>
        )}
      </header>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
