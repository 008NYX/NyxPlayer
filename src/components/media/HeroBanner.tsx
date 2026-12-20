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
    <section className="relative flex min-h-[62vh] items-end overflow-hidden sm:min-h-[68vh]">
      <div className="absolute inset-0 bg-bg">
        {bg && (
          <Image src={bg} alt={item.title} fill priority sizes="100vw" className="object-cover object-[50%_28%] opacity-55" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/80 to-bg/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/35 to-transparent" />
      </div>

      <div className="relative container-app pb-12 pt-28 sm:pb-14">
        <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="max-w-2xl">
            <p className="eyebrow mb-3 text-brand-light">Destaque · {kindText[item.kind]}</p>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.02] tracking-[-0.035em] text-text">
              {item.title}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-text-muted">
              {typeof item.rating === 'number' && item.rating > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                  <Star size={13} className="fill-amber-300" />{item.rating.toFixed(1)}
                </span>
              )}
              {item.year && <span>{item.year}</span>}
              <span>{kindText[item.kind]}</span>
              <span className="rounded-md border border-brand/40 bg-brand/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-light">HD</span>
            </div>

            {item.overview && (
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-text-muted line-clamp-3">{item.overview}</p>
            )}

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={watch} className="btn-primary px-6 py-3 text-[15px]"><Play size={17} className="fill-current" /> Assistir agora</Link>
              <Link href={href} className="btn-ghost px-6 py-3 text-[15px]"><Info size={17} /> Mais detalhes</Link>
            </div>
          </div>

          {poster && (
            <div className="hidden lg:block">
              <div className="poster-frame w-[208px] xl:w-[232px]">
                <Image src={poster} alt={item.title} width={500} height={750} unoptimized className="h-auto w-full object-cover" />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
