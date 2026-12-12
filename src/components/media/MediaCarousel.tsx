"use client";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props { title?: string; subtitle?: string; children: React.ReactNode; className?: string; action?: React.ReactNode; }

export function MediaCarousel({ title, subtitle, children, className, action }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => {
    const el = ref.current; if (!el) return;
    el.scrollBy({ left: dir * Math.round(el.clientWidth * 0.75), behavior: 'smooth' });
  };
  return (
    <section className={cn(title ? "py-5" : "", className)}>
      {(title || action) && (
        <div className="container-app flex items-end justify-between gap-4 mb-4">
          <div>
            {title && <h2 className="section-title">{title}</h2>}
            {subtitle && <p className="text-sm text-text-muted mt-1">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {action}
            <button onClick={() => scroll(-1)} className="btn-icon hidden sm:inline-flex" aria-label="Anterior"><ChevronLeft size={18}/></button>
            <button onClick={() => scroll(1)} className="btn-icon hidden sm:inline-flex" aria-label="Próximo"><ChevronRight size={18}/></button>
          </div>
        </div>
      )}
      <div ref={ref} className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth px-4 sm:px-6 lg:px-8 snap-x snap-mandatory pb-2">
        {children}
      </div>
    </section>
  );
}

export function CarouselItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("snap-start shrink-0 w-[42vw] sm:w-[28vw] md:w-[22vw] lg:w-[16vw] xl:w-[14vw] min-w-[150px] max-w-[240px]", className)}>{children}</div>;
}
