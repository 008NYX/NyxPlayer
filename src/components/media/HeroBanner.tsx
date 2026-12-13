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

const kindText: Record<MediaKind, string> = { filme: "Filme", serie: "Série", anime: "Anime", dorama: "Dorama" };

export function HeroBanner({ item }: { item: HeroItem }) {
  const href = `/${item.kind === 'filme' ? 'filmes' : item.kind === 'serie' ? 'series' : item.kind === 'anime' ? 'animes' : 'doramas'}/${item.id}`;
  const watch = `${href}?play=1`;
  const bg = imgUrl(item.backdrop || item.poster, imgSize('original', 'w780'));
  const poster = imgUrl(item.poster, imgSize('w500', 'w342'));

  return (
    <section className="relative flex min-h-[76vh] items-end overflow-hidden sm:min-h-[82vh]">
      <div className="absolute inset-0 bg-[#08090e]">
        {bg && (
          <div className="absolute inset-0 kenburns">
            <Image src={bg} alt={item.title} fill priority sizes="100vw" className="object-cover object-[50%_28%] opacity-[0.62]" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#08090e] via-[#08090e]/78 to-[#08090e]/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090e] via-[#08090e]/30 to-[#08090e]/10" />
        <div className="absolute inset-0 bg-hero-vignette" />
      </div>

      <div className="relative container-app pb-12 pt-32 sm:pb-16">
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="max-w-2xl">
            <p className="animate-rise eyebrow mb-4 text-brand-light">
              <span className="h-px w-9 bg-brand-gradient" />
              Destaque · {kindText[item.kind]}
            </p>

            <h1 className="animate-rise [animation-delay:.06s] font-display text-[2.6rem] sm:text-6xl lg:text-[4.25rem] font-extrabold leading-[0.95] tracking-[-0.04em] text-white drop-shadow-[0_20px_50px_rgba(0,0,0,0.7)]">
              {item.title}
            </h1>

            <div className="animate-rise [animation-delay:.12s] mt-6 flex flex-wrap items-center gap-2.5 text-[13px]">
              {typeof item.rating === 'number' && item.rating > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] ring-1 ring-white/10 px-3 py-1.5 font-semibold text-amber-300 backdrop-blur">
                  <Star size={13} className="fill-amber-300" />{item.rating.toFixed(1)}
                </span>
              )}
              {item.year && <span className="rounded-full bg-white/[0.06] ring-1 ring-white/10 px-3 py-1.5 text-white/85 backdrop-blur">{item.year}</span>}
              <span className="rounded-full bg-white/[0.06] ring-1 ring-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80 backdrop-blur">{kindText[item.kind]}</span>
              <span className="rounded-full border border-brand/40 bg-brand/15 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-light">HD</span>
            </div>

            {item.overview && (
              <p className="animate-rise [animation-delay:.18s] mt-5 max-w-xl text-[15px] leading-relaxed text-[#cfd5df] line-clamp-3">{item.overview}</p>
            )}

            <div className="animate-rise [animation-delay:.24s] mt-9 flex flex-wrap items-center gap-3">
              <Link href={watch} className="btn-primary px-7 py-3.5 text-[15px]"><Play size={18} className="fill-white" /> Assistir agora</Link>
              <Link href={href} className="btn-ghost px-7 py-3.5 text-[15px]"><Info size={18} /> Mais detalhes</Link>
            </div>
          </div>

          {poster && (
            <div className="animate-rise [animation-delay:.2s] hidden lg:block">
              <div className="poster-frame w-[228px] xl:w-[252px]">
                <Image src={poster} alt={item.title} width={500} height={750} unoptimized className="h-auto w-full object-cover" />
              </div>
            </div>
          )}
        </div>

        <div className="mt-14 h-px w-full bg-gradient-to-r from-white/15 via-white/5 to-transparent" />
      </div>
    </section>
  );
}
