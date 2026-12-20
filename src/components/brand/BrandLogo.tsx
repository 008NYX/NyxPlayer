export function BrandLogo({ className = "h-10" }: { className?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center">
      <img
        src="/brand/logo-white.png"
        alt="NyxPlayer"
        width={512}
        height={280}
        className={`brand-logo-dark w-auto ${className}`}
      />
      <img
        src="/brand/logo-black.png"
        alt=""
        aria-hidden="true"
        width={512}
        height={280}
        className={`brand-logo-light w-auto ${className}`}
      />
    </span>
  );
}
