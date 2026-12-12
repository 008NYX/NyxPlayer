"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, X, Play, Tv, Film, Clapperboard, Sparkles, Heart, Radio, Calendar, Settings } from "lucide-react";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";
import { SearchDialog } from "@/components/search/SearchDialog";

const icons: Record<string, React.ReactNode> = {
  "/": <Play size={15} />, "/filmes": <Film size={15} />, "/series": <Clapperboard size={15} />,
  "/animes": <Sparkles size={15} />, "/doramas": <Heart size={15} />, "/canais": <Tv size={15} />, "/eventos": <Radio size={15} />,
};

export function Header() {
  const path = usePathname();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <header className={cn("fixed top-0 inset-x-0 z-50 transition-all duration-300", solid || open ? "bg-[#0b0d12]/92 backdrop-blur-xl border-b border-line" : "bg-gradient-to-b from-black/70 to-transparent")}>
        <div className="container-app h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 group" aria-label="NyxPlayer início">
              <span className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center shadow-glow">
                <Play size={16} className="text-white fill-white ml-0.5" />
              </span>
              <span className="text-lg font-bold tracking-tight text-white">Nyx<span className="text-brand-light">Player</span></span>
            </Link>
            <nav className="hidden lg:flex items-center gap-1" aria-label="Principal">
              {site.nav.map(n => {
                const active = n.href === '/' ? path === '/' : path.startsWith(n.href);
                return (
                  <Link key={n.href} href={n.href} className={cn("px-3 py-2 text-sm rounded-md transition-colors inline-flex items-center gap-2", active ? "text-white bg-white/5" : "text-text-muted hover:text-white hover:bg-white/5")}>
                    <span className="opacity-70">{icons[n.href]}</span>{n.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setSearchOpen(true)} className="hidden sm:inline-flex items-center gap-2 h-10 px-3 rounded-lg bg-white/5 border border-line text-text-muted hover:text-white hover:bg-white/10 transition text-sm" aria-label="Pesquisar (Ctrl+K)">
              <Search size={16} /><span className="hidden md:inline">Buscar...</span>
              <kbd className="hidden md:inline ml-2 text-[10px] px-1.5 py-0.5 rounded bg-white/5 border border-line">Ctrl K</kbd>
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
          <div className="lg:hidden border-t border-line bg-[#0b0d12]/98 backdrop-blur-xl">
            <nav className="container-app py-4 grid grid-cols-2 gap-1" aria-label="Menu móvel">
              {site.nav.map(n => {
                const active = n.href === '/' ? path === '/' : path.startsWith(n.href);
                return (
                  <Link key={n.href} href={n.href} className={cn("px-3 py-3 rounded-lg text-sm flex items-center gap-3", active ? "bg-brand/10 text-white" : "text-text-muted hover:bg-white/5 hover:text-white")}>
                    <span className="text-brand-light">{icons[n.href]}</span>{n.label}
                  </Link>
                );
              })}
              <Link href="/calendario" className="px-3 py-3 rounded-lg text-sm flex items-center gap-3 text-text-muted hover:bg-white/5 hover:text-white"><Calendar size={15} className="text-brand-light"/>Calendário</Link>
              <Link href="/configuracoes" className="px-3 py-3 rounded-lg text-sm flex items-center gap-3 text-text-muted hover:bg-white/5 hover:text-white"><Settings size={15} className="text-brand-light"/>Configurações</Link>
            </nav>
          </div>
        )}
      </header>
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
