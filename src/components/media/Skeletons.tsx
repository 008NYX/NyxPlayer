export function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[14px] border border-line bg-bg-card">
      <div className="aspect-[2/3] skeleton rounded-none" />
      <div className="space-y-2 p-3">
        <div className="h-4 skeleton w-5/6" />
        <div className="h-3 skeleton w-1/3" />
      </div>
    </div>
  );
}

export function RowSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="flex gap-4 overflow-hidden px-4 sm:px-6 lg:px-8">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="shrink-0 w-[42vw] sm:w-[28vw] md:w-[22vw] lg:w-[16vw] xl:w-[14vw] min-w-[150px] max-w-[240px]">
          <CardSkeleton />
        </div>
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative min-h-[62vh] sm:min-h-[68vh] flex items-end bg-bg-soft">
      <div className="absolute inset-0 skeleton rounded-none" />
      <div className="relative container-app pb-12 pt-28 space-y-4 max-w-2xl">
        <div className="h-3 w-32 skeleton" />
        <div className="h-12 w-3/4 skeleton" />
        <div className="h-4 w-full skeleton" />
        <div className="h-4 w-2/3 skeleton" />
        <div className="flex gap-3 pt-2"><div className="h-11 w-40 skeleton rounded-[10px]"/><div className="h-11 w-40 skeleton rounded-[10px]"/></div>
      </div>
    </div>
  );
}
