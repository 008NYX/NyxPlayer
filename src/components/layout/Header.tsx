"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, X, Settings, Calendar, Layers, LogIn, UserRound, Baby } from "lucide-react";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";
import { SearchDialog } from "@/components/search/SearchDialog";
import { useProfile } from "@/components/profile/ProfileProvider";

export function Header() {
  const path = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { loggedIn: logged, active: activeProfile } = useProfile();
  const isKids = activeProfile?.kind === 'kids';
  const navItems = isKids ? site.nav.filter((n) => n.label !== 'Canais' && n.label !== 'Eventos') : site.nav;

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
          "fixed top-0 inset-x-0 z-50 transition-colors duration-200 border-b",
          solid || open ? "bg-bg/95 backdrop-blur-xl border-line" : "bg-bg/65 backdrop-blur-md border-transparent"
        )}
      >
        <div className="container-app h-16 flex items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-6">
            <Link href="/inicio" className="flex shrink-0 items-center gap-2.5" aria-label="NyxPlayer início">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/favicon.svg" alt="NyxPlayer" width={32} height={32} className="h-8 w-8 rounded-[8px]" />
              <span className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-text">
                Nyx<span className="text-brand-light">Player</span>
              </span>
              {isKids && (
                <span className="inline-flex items-center gap-1 rounded-md border border-brand/40 bg-brand/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-light" title="Perfil infantil">
                  <Baby size={12} /> Kids
                </span>
              )}
            </Link>

            <nav className="hidden min-w-0 lg:flex items-center gap-1" aria-label="Principal">
              {navItems.map(n => {
                const isActive = active(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "shrink-0 px-3 py-1.5 text-[13px] font-medium rounded-lg whitespace-nowrap transition-colors duration-150",
                      isActive ? "bg-bg-hover text-text" : "text-text-muted hover:text-text"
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
              className="hidden md:inline-flex items-center gap-2 h-9 pl-3 pr-2 rounded-[10px] bg-bg-card border border-line text-text-muted hover:text-text hover:bg-bg-hover transition-colors duration-150 text-[13px]"
              aria-label="Pesquisar"
            >
              <Search size={15} />
              <span className="hidden xl:inline">Buscar</span>
              <kbd className="hidden xl:inline-flex items-center rounded-md border border-line px-1.5 py-0.5 text-[10px] text-text-dim">Ctrl K</kbd>
            </button>
            <button onClick={() => setSearchOpen(true)} className="md:hidden btn-icon !h-9 !w-9" aria-label="Pesquisar"><Search size={17} /></button>

            {logged ? (
              <>
                <Link
                  href="/perfis"
                  className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-[10px] bg-bg-card border border-line text-text-muted hover:text-text hover:bg-bg-hover transition-colors text-[13px]"
                  aria-label="Trocar de perfil"
                  title="Trocar de perfil"
                >
                  {activeProfile ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={activeProfile.avatar} alt={activeProfile.name} className="h-6 w-6 rounded-full object-cover bg-bg-hover" />
                  ) : (
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-brand/20 text-brand-light"><UserRound size={14} /></span>
                  )}
                  <span className="hidden sm:inline max-w-[110px] truncate">{activeProfile?.name || "Perfis"}</span>
                </Link>
                <Link href="/configuracoes" className="btn-icon hidden sm:inline-flex" aria-label="Configurações" title="Configurações">
                  <Settings size={16} />
                </Link>
              </>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 h-9 px-4 rounded-[10px] bg-brand text-white text-[13px] font-semibold hover:brightness-110 transition"
                aria-label="Entrar"
              >
                <LogIn size={15} /> <span className="hidden sm:inline">Entrar</span>
              </Link>
            )}

            <button className="lg:hidden btn-icon" onClick={() => setOpen(v => !v)} aria-label="Menu" aria-expanded={open}>
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-line bg-bg animate-slideDown">
            <nav className="container-app py-4 grid grid-cols-2 gap-1.5" aria-label="Menu móvel">
              {navItems.map(n => {
                const isActive = active(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={cn(
                      "px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                      isActive ? "bg-bg-hover text-text" : "text-text-muted hover:bg-bg-hover hover:text-text"
                    )}
                  >
                    {n.label}
                  </Link>
                );
              })}
              {!isKids && (
                <>
                  <Link href="/calendario" className="px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 text-text-muted hover:bg-bg-hover hover:text-text transition-colors">
                    <Calendar size={15} className="text-text-dim" /> Calendário
                  </Link>
                  <Link href="/provedores" className="px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 text-text-muted hover:bg-bg-hover hover:text-text transition-colors">
                    <Layers size={15} className="text-text-dim" /> Provedores
                  </Link>
                </>
              )}
              {logged && (
                <Link href="/perfis" className="px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 text-text-muted hover:bg-bg-hover hover:text-text transition-colors">
                  <UserRound size={15} className="text-text-dim" /> Trocar perfil
                </Link>
              )}
              <Link href="/configuracoes" className="px-3 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 text-text-muted hover:bg-bg-hover hover:text-text transition-colors">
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
