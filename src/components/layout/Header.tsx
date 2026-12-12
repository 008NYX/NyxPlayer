"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, X, Play, Tv, Film, Clapperboard, Sparkles, Heart, Radio, Calendar, Settings, Zap, Layers } from "lucide-react";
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

  useEffect(() => { setLiteState(isLite()); }, []);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 20);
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

  return (
    <>
      <header
        className={cn(
          "fixed top-0 inset-x-0 z-50 transition-all duration-500 ease-smooth",
          solid || open
            ? "bg-[#0b0d12]/85 backdrop-blur-2xl border-b border-white/10 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.9)]"
            : "bg-gradient-to-b from-black/70 to-transparent"
        )}
      >
        <div className="container-app h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link href="/inicio" className="group flex items-center gap-2" aria-label="NyxPlayer início">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/favicon.svg"
                alt="NyxPlayer"
                width={32}
                height={32}
                className="w-8 h-8 rounded-xl shadow-glow transition-transform duration-500 group-hover:rotate-[8deg] group-hover:scale-105"
              />
              <span className="text-lg font-extrabold tracking-tight text-white">
                Nyx<span className="text-gradient">Player</span>
              </span>
            </Link>

            <nav className="hidden lg:flex items-center gap-1" aria-label="Principal">
              {site.nav.map(n => {
                const active = path.startsWith(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={cn(
                      "group relative px-3 py-2 text-sm rounded-lg inline-flex items-center gap-2 whitespace-nowrap transition-all duration-300",
                      active ? "text-white" : "text-text-muted hover:text-white"
                    )}
                  >
                    <span className={cn("transition-transform duration-300 group-hover:-translate-y-0.5", active ? "opacity-100 text-brand-light" : "opacity-60")}>{icons[n.href]}</span>
                    {n.label}
                    <span
                      className={cn(
                        "absolute left-3 right-3 -bottom-0.5 h-0.5 rounded-full bg-brand-gradient origin-left transition-transform duration-300 ease-smooth",
                        active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                      )}
                    />
                    {active && <span className="absolute inset-0 -z-10 rounded-lg bg-white/[0.06]" />}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleLite}
              title={lite ? "Desativar modo leve" : "Ativar modo leve (TV box)"}
              aria-label={lite ? "Desativar modo leve" : "Ativar modo leve"}
              aria-pressed={lite}
              className={cn("btn-icon", lite && "bg-brand/20 border-brand/50 text-brand-light")}
            >
              <Zap size={18} className={lite ? "fill-brand-light" : undefined} />
            </button>
            <button onClick={() => setSearchOpen(true)} className="hidden sm:inline-flex items-center gap-2 h-10 px-3 rounded-xl bg-white/5 border border-line text-text-muted hover:text-white hover:bg-white/10 hover:border-white/20 transition-all duration-300 text-sm" aria-label="Pesquisar">
              <Search size={16} /><span className="hidden md:inline">Buscar...</span>
            </button>
            <button onClick={() => setSearchOpen(true)} className="sm:hidden btn-icon" aria-label="Pesquisar"><Search size={18} /></button>
            <Link href="/calendario" className="hidden md:inline-flex btn-icon" aria-label="Calendário"><Calendar size={18} /></Link>
            <Link href="/configuracoes" className="hidden md:inline-flex btn-icon" aria-label="Configurações"><Settings size={18} /></Link>
            <button className="lg:hidden btn-icon" onClick={() => setOpen(v => !v)} aria-label="Menu" aria-expanded={open}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {open && (
          <div className="lg:hidden border-t border-white/10 bg-[#0b0d12]/95 backdrop-blur-2xl animate-slideDown">
            <nav className="container-app py-4 grid grid-cols-2 gap-1.5" aria-label="Menu móvel">
              {site.nav.map(n => {
                const active = path.startsWith(n.href);
                return (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={cn(
                      "px-3 py-3 rounded-xl text-sm flex items-center gap-3 transition-all duration-300 active:scale-[.98]",
                      active ? "bg-brand/15 text-white border border-brand/30" : "text-text-muted hover:bg-white/5 hover:text-white border border-transparent"
                    )}
                  >
                    <span className="text-brand-light">{icons[n.href]}</span>{n.label}
                  </Link>
                );
              })}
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
