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
}

export function MediaCard({ id, kind, title, poster, image, rating, year, badge, className, progress, subtitle, href: hrefProp }: MediaCardProps) {
  const base = `/${kind === 'filme' ? 'filmes' : kind === 'serie' ? 'series' : kind === 'anime' ? 'animes' : 'doramas'}/${id}`;
  const params = new URLSearchParams();
  if (title && !title.startsWith('Carregando')) params.set('title', title);
  const pic = poster || image;
  if (pic) params.set('poster', pic);
  const href = hrefProp || (params.toString() ? `${base}?${params.toString()}` : base);
  const src = imgUrl(poster || image || undefined, imgSize('w500', 'w342'));

  return (
    <Link
      href={href}
      className={cn(
        "group card-glow relative block rounded-2xl overflow-hidden bg-bg-card border border-line transition-all duration-500 ease-smooth hover:-translate-y-2 hover:border-brand/40 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
        className
      )}
    >
      <div className="aspect-[2/3] relative bg-[#11141c] shine">
        {src ? (
          <Image src={src} alt={title} fill sizes="(max-width:640px) 45vw, (max-width:1024px) 22vw, 15vw" className="object-cover transition duration-700 ease-smooth group-hover:scale-[1.07] group-hover:brightness-[.8]" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-b from-[#1a1f2b] to-[#10131a]">
            <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-brand-light transition-transform duration-500 group-hover:scale-110"><Play size={20} className="ml-0.5"/></div>
            <span className="text-xs text-text-dim text-center line-clamp-3 px-2">{title}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent opacity-80" />

        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-300 ease-smooth">
          <span className="w-12 h-12 rounded-full bg-brand-gradient text-white flex items-center justify-center shadow-glow scale-90 group-hover:scale-100 transition-transform duration-300"><Play size={20} className="fill-white ml-0.5"/></span>
        </div>

        {badge && <span className="absolute top-2 left-2 text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-md bg-black/60 border border-white/10 text-white/90 backdrop-blur">{badge}</span>}
        {typeof rating === 'number' && rating > 0 && (
          <span className="absolute top-2 right-2 text-[10px] font-semibold px-1.5 py-1 rounded-md bg-black/60 border border-white/10 text-amber-300 inline-flex items-center gap-1 backdrop-blur">
            <Star size={10} className="fill-amber-300" />{rating.toFixed(1)}
          </span>
        )}
        {typeof progress === 'number' && progress > 0 && (
          <div className="absolute left-0 right-0 bottom-0 h-1 bg-black/50">
            <div className="h-full bg-brand-gradient" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        )}
      </div>

      <div className="p-3">
        <h3 className="text-sm font-medium text-white/95 line-clamp-2 leading-snug min-h-[2.4em] group-hover:text-white transition-colors">{title}</h3>
        {subtitle && <p className="text-[11px] text-text-muted mt-0.5 line-clamp-1">{subtitle}</p>}
        <p className="text-[11px] text-text-muted mt-1">{year || kind}</p>
      </div>
    </Link>
  );
}
