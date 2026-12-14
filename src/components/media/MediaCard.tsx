"use client";
import Link from "next/link";
import Image from "next/image";
import { Play, Star } from "lucide-react";
import { cn, imgUrl } from "@/lib/utils";
import { imgSize } from "@/lib/lite";
import { MediaKind } from "@/types";

export interface MediaCardProps {
  id: string;
  kind: MediaKind;
  title: string;
  poster?: string | null;
  image?: string | null;
  rating?: number;
  year?: string | number;
  badge?: string;
  className?: string;
  progress?: number;
  subtitle?: string;
  href?: string;
  loading?: boolean;
  dubbed?: boolean;
}

const kindLabel: Record<MediaKind, string> = { filme: "Filme", serie: "Série", anime: "Anime", dorama: "Dorama" };

export function MediaCard({ id, kind, title, poster, image, rating, year, badge, className, progress, subtitle, href: hrefProp, dubbed }: MediaCardProps) {
  const base = `/${kind === 'filme' ? 'filmes' : kind === 'serie' ? 'series' : kind === 'anime' ? 'animes' : 'doramas'}/${id}`;
  const params = new URLSearchParams();
  if (title && !title.startsWith('Carregando')) params.set('title', title);
  const pic = poster || image;
  if (pic) params.set('poster', pic);
  const href = hrefProp || (params.toString() ? `${base}?${params.toString()}` : base);
  const src = imgUrl(poster || image || undefined, imgSize('w500', 'w342'));
  const meta = [year ? String(year) : null, kindLabel[kind]].filter(Boolean).join(" · ");

  return (
    <Link
      href={href}
      className={cn(
        "group relative block rounded-[18px] outline-none focus-visible:ring-2 focus-visible:ring-brand/70 focus-visible:ring-offset-4 focus-visible:ring-offset-bg",
        className
      )}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-[18px] bg-[#10131a] ring-1 ring-white/[0.06] transition-all duration-500 ease-smooth group-hover:-translate-y-1.5 group-hover:ring-brand/45 group-hover:shadow-lift">
        {src ? (
          <Image
            src={src}
            alt={title}
            fill
            sizes="(max-width:640px) 45vw, (max-width:1024px) 22vw, 15vw"
            className="object-cover transition duration-[900ms] ease-smooth group-hover:scale-[1.06] group-hover:brightness-[0.85]"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-b from-[#171b25] to-[#0e1118]">
            <div className="w-12 h-12 rounded-full bg-white/[0.06] ring-1 ring-white/10 flex items-center justify-center text-brand-light">
              <Play size={18} className="ml-0.5" />
            </div>
            <span className="text-[11px] text-text-dim text-center line-clamp-3 px-2">{title}</span>
          </div>
        )}

        {/* leitura: escurece a base e aquece o topo */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10 opacity-90" />
        <div className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-black/45 to-transparent" />

        {/* ação no hover */}
        <div className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <span className="grid place-items-center w-14 h-14 rounded-full bg-black/45 backdrop-blur-md ring-1 ring-white/25 shadow-[0_20px_50px_-20px_rgba(0,0,0,1)] scale-90 group-hover:scale-100 transition-transform duration-300 ease-smooth">
            <Play size={20} className="fill-white text-white ml-0.5" />
          </span>
        </div>

        {typeof rating === 'number' && rating > 0 && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-1 text-[10px] font-semibold text-amber-300 ring-1 ring-white/10 backdrop-blur">
            <Star size={10} className="fill-amber-300" />{rating.toFixed(1)}
          </span>
        )}
        {dubbed && (
          <span className="absolute top-3 left-3 rounded-md bg-emerald-400/90 px-1.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-emerald-950 shadow-lg">Dublado</span>
        )}
        {badge && !rating && (
          <span className="absolute bottom-3 left-3 rounded-md bg-black/55 px-1.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/85 ring-1 ring-white/10 backdrop-blur">{badge}</span>
        )}

        {typeof progress === 'number' && progress > 0 && (
          <div className="absolute left-0 right-0 bottom-0 h-[3px] bg-black/60">
            <div className="h-full bg-brand-gradient shadow-[0_0_12px_rgba(229,9,69,0.8)]" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        )}
      </div>

      <div className="px-0.5 pt-3">
        <h3 className="font-display text-[13.5px] font-semibold leading-snug text-white/95 line-clamp-2 min-h-[2.5em] transition-colors group-hover:text-white">{title}</h3>
        <p className="mt-1 text-[11px] text-text-dim line-clamp-1">{meta}</p>
        {subtitle && <p className="text-[11px] text-brand-light/90 mt-0.5 line-clamp-1">{subtitle}</p>}
      </div>
    </Link>
  );
}
