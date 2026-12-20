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
        "group relative block rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-brand/70 focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
        className
      )}
    >
      <div className="media-card-frame relative aspect-[2/3] overflow-hidden rounded-[14px] bg-surface-2 border border-line transition-colors duration-200 group-hover:border-brand/60">
        {src ? (
          <Image
            src={src}
            alt={title}
            fill
            sizes="(max-width:640px) 45vw, (max-width:1024px) 22vw, 15vw"
            className="object-cover transition-[transform,filter] duration-300 ease-out group-hover:scale-[1.04] group-hover:brightness-[0.88]"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 bg-surface-2">
            <div className="w-10 h-10 rounded-full bg-bg-hover flex items-center justify-center text-brand-light">
              <Play size={16} className="ml-0.5" />
            </div>
            <span className="text-[11px] text-text-dim text-center line-clamp-3 px-2">{title}</span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />

        <div className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <span className="grid place-items-center w-11 h-11 rounded-full bg-black/55 ring-1 ring-white/25">
            <Play size={17} className="fill-white text-white ml-0.5" />
          </span>
        </div>

        {typeof rating === 'number' && rating > 0 && (
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
            <Star size={10} className="fill-amber-300" />{rating.toFixed(1)}
          </span>
        )}
        {dubbed && (
          <span className="absolute top-2.5 left-2.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-white/90 border border-white/15">Dublado</span>
        )}
        {badge && !rating && (
          <span className="absolute bottom-2.5 left-2.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white/90 border border-white/15">{badge}</span>
        )}

        {typeof progress === 'number' && progress > 0 && (
          <div className="absolute left-0 right-0 bottom-0 h-[3px] bg-white/20">
            <div className="h-full bg-brand" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        )}
      </div>

      <div className="px-0.5 pt-2.5">
        <h3 className="font-display text-[13.5px] font-semibold leading-snug text-text line-clamp-2 min-h-[2.5em]">{title}</h3>
        <p className="mt-1 text-[11px] text-text-dim line-clamp-1">{meta}</p>
        {subtitle && <p className="text-[11px] text-brand-light mt-0.5 line-clamp-1">{subtitle}</p>}
      </div>
    </Link>
  );
}
