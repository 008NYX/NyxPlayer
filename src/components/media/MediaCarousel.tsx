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
    <section className={cn(title ? "py-2" : "", className)}>
      {(title || action) && (
        <div className="container-app flex items-end justify-between gap-4 mb-5">
          <div>
            {title && <h2 className="font-display text-[22px] sm:text-2xl font-bold tracking-[-0.025em] text-white">{title}</h2>}
            {subtitle && <p className="text-[13px] text-text-muted mt-1">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {action}
            <button onClick={() => scroll(-1)} className="btn-icon" aria-label="Anterior"><ChevronLeft size={17}/></button>
            <button onClick={() => scroll(1)} className="btn-icon" aria-label="Próximo"><ChevronRight size={17}/></button>
          </div>
        </div>
      )}
      <div className="relative">
        <div ref={ref} className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth px-4 sm:px-6 lg:px-8 snap-x snap-mandatory pb-2 carousel-mask">
          {children}
        </div>
      </div>
    </section>
  );
}

export function CarouselItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("snap-start shrink-0 w-[42vw] sm:w-[28vw] md:w-[22vw] lg:w-[16vw] xl:w-[14vw] min-w-[150px] max-w-[240px]", className)}>{children}</div>;
}
