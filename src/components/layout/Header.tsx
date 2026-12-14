"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, X, Play, Tv, Film, Clapperboard, Sparkles, Heart, Radio, Calendar, Settings, Zap, Layers, LogIn, UserRound } from "lucide-react";
import { isLite, toggleLite } from "@/lib/lite";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";
import { SearchDialog } from "@/components/search/SearchDialog";

const icons: Record<string, React.ReactNode> = {
  "/": <Play size={15} />, "/filmes": <Film size={15} />, "/series": <Clapperboard size={15} />,
  "/animes": <Sparkles size={15} />, "/doramas": <Heart size={15} />, "/provedores": <Layers size={15} />,
  "/canais": <Tv size={15} />, "/eventos": <Radio size={15} />,
};

export function Header() {
  const path = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [lite, setLiteState] = useState(false);
  const [logged, setLogged] = useState(false);

  useEffect(() => { setLiteState(isLite()); }, []);

  // Só mostra o botão certo: entrar ou minha conta.
  useEffect(() => {
    let alive = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive) setLogged(Boolean(j?.ok)); })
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
          "fixed top-0 inset-x-0 z-50 transition-all duration-500 ease-smooth",
          solid || open
            ? "bg-[#08090e]/80 backdrop-blur-2xl border-b border-white/[0.07] shadow-[0_24px_60px_-40px_rgba(0,0,0,1)]"
            : "bg-gradient-to-b from-black/60 via-black/10 to-transparent border-b border-transparent"
        )}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/60 to-transparent opacity-70" />
        <div className="container-app h-16 flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <Link href="/inicio" className="group flex items-center gap-2.5" aria-label="NyxPlayer início">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/favicon.svg"
                alt="NyxPlayer"
                width={34}
                height={34}
                className="w-[34px] h-[34px] rounded-[11px] shadow-glow transition-transform duration-500 ease-smooth group-hover:scale-105"
              />
              <span className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-white">
                Nyx<span className="text-brand-light">Player</span>
              </span>
            </Link>

            <nav className="hidden min-w-0 lg:flex items-center gap-0.5 overflow-x-auto scrollbar-hide" aria-label="Principal">
              {site.nav.map(n => {
                const isActive = active(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "group relative shrink-0 px-2.5 py-2 text-[12.5px] font-medium rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-300",
                      // Itens secundários só aparecem quando há espaço de sobra.
                      (n.href === "/provedores" || n.href === "/guia") && "hidden xl:inline-flex",
                      isActive ? "text-white" : "text-text-muted hover:text-white"
                    )}
                  >
                    <span className={cn("transition-colors", isActive ? "text-brand-light" : "text-text-dim group-hover:text-text-muted")}>{icons[n.href]}</span>
                    {n.label}
                    <span
                      className={cn(
                        "absolute left-2.5 right-2.5 bottom-0 h-[2px] rounded-full bg-brand-gradient transition-transform duration-300 ease-smooth",
                        isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                      )}
                    />
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={toggleLite}
              title={lite ? "Desativar modo leve" : "Ativar modo leve (TV box)"}
              aria-label={lite ? "Desativar modo leve" : "Ativar modo leve"}
              aria-pressed={lite}
              className={cn("btn-icon", lite && "bg-brand/20 border-brand/50 text-brand-light")}
            >
              <Zap size={17} className={lite ? "fill-brand-light" : undefined} />
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden md:inline-flex items-center gap-2 h-10 px-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-text-muted hover:text-white hover:bg-white/[0.09] hover:border-white/15 transition-all duration-300 text-[13px]"
              aria-label="Pesquisar"
            >
              <Search size={15} />
              <span className="hidden 2xl:inline">Buscar…</span>
            </button>
            <button onClick={() => setSearchOpen(true)} className="md:hidden btn-icon" aria-label="Pesquisar"><Search size={18} /></button>
            {logged ? (
              <Link href="/configuracoes" className="inline-flex items-center gap-2 h-10 px-2.5 sm:px-3 rounded-xl bg-white/[0.05] border border-white/[0.08] text-text-muted hover:text-white hover:bg-white/[0.09] transition text-[13px]" aria-label="Minha conta">
                <UserRound size={16} /> <span className="hidden sm:inline">Minha conta</span>
              </Link>
            ) : (
              <Link href="/login" className="inline-flex items-center gap-2 h-10 px-3 sm:px-3.5 rounded-xl bg-brand-gradient text-white text-[13px] font-semibold shadow-glow hover:brightness-110 transition" aria-label="Entrar">
                <LogIn size={16} /> <span className="hidden sm:inline">Entrar</span>
              </Link>
            )}
            <Link href="/calendario" className="hidden xl:inline-flex btn-icon" aria-label="Calendário"><Calendar size={17} /></Link>
            <Link href="/configuracoes" className="hidden xl:inline-flex btn-icon" aria-label="Configurações"><Settings size={17} /></Link>
            <button className="lg:hidden btn-icon" onClick={() => setOpen(v => !v)} aria-label="Menu" aria-expanded={open}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-white/[0.07] bg-[#08090e]/95 backdrop-blur-2xl animate-slideDown">
            <nav className="container-app py-4 grid grid-cols-2 gap-1.5" aria-label="Menu móvel">
              {site.nav.map(n => {
                const isActive = active(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={cn(
                      "px-3 py-3 rounded-xl text-sm flex items-center gap-3 transition-all duration-300 active:scale-[.98]",
                      isActive ? "bg-brand/15 text-white border border-brand/30" : "text-text-muted hover:bg-white/5 hover:text-white border border-transparent"
                    )}
                  >
                    <span className="text-brand-light">{icons[n.href]}</span>{n.label}
                  </Link>
                );
              })}
              <Link href={logged ? "/configuracoes" : "/login"} className="px-3 py-3 rounded-xl text-sm flex items-center gap-3 text-text-muted hover:bg-white/5 hover:text-white transition">
                {logged ? <UserRound size={15} className="text-brand-light" /> : <LogIn size={15} className="text-brand-light" />}
                {logged ? "Minha conta" : "Entrar"}
              </Link>
              <Link href="/calendario" className="px-3 py-3 rounded-xl text-sm flex items-center gap-3 text-text-muted hover:bg-white/5 hover:text-white transition"><Calendar size={15} className="text-brand-light" />Calendário</Link>
              <Link href="/configuracoes" className="px-3 py-3 rounded-xl text-sm flex items-center gap-3 text-text-muted hover:bg-white/5 hover:text-white transition"><Settings size={15} className="text-brand-light" />Configurações</Link>
            </nav>
          </div>
        )}
      </header>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
