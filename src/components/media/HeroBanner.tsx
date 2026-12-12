"use client";
import Image from "next/image";
import Link from "next/link";
import { Play, Info, Star } from "lucide-react";
import { imgUrl } from "@/lib/utils";
import { imgSize } from "@/lib/lite";
import { MediaKind } from "@/types";

export interface HeroItem {
  id: string; kind: MediaKind; title: string; overview?: string; backdrop?: string | null; poster?: string | null; rating?: number; year?: string; badge?: string;
}

export function HeroBanner({ item }: { item: HeroItem }) {
  const href = `/${item.kind === 'filme' ? 'filmes' : item.kind === 'serie' ? 'series' : item.kind === 'anime' ? 'animes' : 'doramas'}/${item.id}`;
  const watch = `${href}?play=1`;
  const bg = imgUrl(item.backdrop || item.poster, imgSize('original', 'w780'));
  return (
    <section className="relative min-h-[78vh] sm:min-h-[82vh] flex items-end overflow-hidden">
      <div className="absolute inset-0 bg-[#0b0d12]">
        {bg && (
          <div className="absolute inset-0 kenburns">
            <Image src={bg} alt={item.title} fill priority sizes="100vw" className="object-cover object-center opacity-60" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0d12] via-[#0b0d12]/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d12] via-[#0b0d12]/25 to-transparent" />
        <div className="absolute inset-0 bg-hero-vignette" />
      </div>

      <div className="relative container-app pb-16 pt-28 sm:pt-32">
        <div className="max-w-2xl">
          <p className="animate-rise inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] uppercase text-brand-light mb-4">
            <span className="w-8 h-px bg-brand-gradient" /> Destaque {item.kind === 'filme' ? 'em Filmes' : 'em Séries'}
          </p>

          <h1 className="animate-rise [animation-delay:.08s] text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.05] drop-shadow-[0_8px_30px_rgba(0,0,0,0.6)]">
            {item.title}
          </h1>

          <div className="animate-rise [animation-delay:.16s] flex flex-wrap items-center gap-3 mt-5 text-sm text-text-muted">
            {typeof item.rating === 'number' && item.rating > 0 && (
              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold"><Star size={14} className="fill-amber-300" />{item.rating.toFixed(1)}</span>
            )}
            {item.year && <span>{item.year}</span>}
            <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/15 text-xs text-white/85 uppercase">{item.kind}</span>
            <span className="px-2 py-0.5 rounded-md bg-brand/20 border border-brand/40 text-xs text-brand-light">HD</span>
          </div>

          {item.overview && (
            <p className="animate-rise [animation-delay:.24s] mt-5 text-sm sm:text-base text-[#d7dbe4] leading-relaxed line-clamp-3 max-w-xl">{item.overview}</p>
          )}

          <div className="animate-rise [animation-delay:.32s] mt-8 flex flex-wrap items-center gap-3">
            <Link href={watch} className="btn-primary px-6 py-3 text-base"><Play size={18} className="fill-white" /> Assistir agora</Link>
            <Link href={href} className="btn-ghost px-6 py-3 text-base"><Info size={18} /> Mais detalhes</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
