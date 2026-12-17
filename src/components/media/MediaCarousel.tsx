"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props { title?: string; subtitle?: string; children: React.ReactNode; className?: string; action?: React.ReactNode; }

export function MediaCarousel({ title, subtitle, children, className, action }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  const scroll = (dir: number) => {
    const el = ref.current; if (!el) return;
    el.scrollBy({ left: dir * Math.round(el.clientWidth * 0.75), behavior: 'smooth' });
  };

  useEffect(() => {
    update();
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => { ro.disconnect(); window.removeEventListener('resize', update); };
  }, [update]);

  return (
    <section className={cn(title ? "py-2" : "", className)}>
      {(title || action) && (
        <div className="container-app flex items-end justify-between gap-4 mb-5">
          <div>
            {title && <h2 className="font-display text-[22px] sm:text-2xl font-bold tracking-[-0.025em] text-white">{title}</h2>}
            {subtitle && <p className="text-[13px] text-text-muted mt-1">{subtitle}</p>}
          </div>
          {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
        </div>
      )}
      <div className="relative">
        <div
          ref={ref}
          onScroll={update}
          className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth px-4 sm:px-6 lg:px-8 snap-x snap-mandatory pb-2 carousel-mask"
        >
          {children}
        </div>
        <button
          type="button"
          onClick={() => scroll(-1)}
          disabled={!canLeft}
          tabIndex={-1}
          aria-label="Rolar para a esquerda"
          className={cn(
            "absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full grid place-items-center bg-black/75 text-white border border-white/15 backdrop-blur transition-opacity duration-200 hover:bg-brand hover:border-brand",
            canLeft ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          disabled={!canRight}
          tabIndex={-1}
          aria-label="Rolar para a direita"
          className={cn(
            "absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full grid place-items-center bg-black/75 text-white border border-white/15 backdrop-blur transition-opacity duration-200 hover:bg-brand hover:border-brand",
            canRight ? "opacity-100" : "opacity-0 pointer-events-none"
          )}
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}

export function CarouselItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("snap-start shrink-0 w-[42vw] sm:w-[28vw] md:w-[22vw] lg:w-[16vw] xl:w-[14vw] min-w-[150px] max-w-[240px]", className)}>{children}</div>;
}
