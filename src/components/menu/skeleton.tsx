/** Placeholder while the menu loads — mirrors Ink & Porcelain layout. */
export function MenuSkeleton() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Chargement du menu">
      <div className="flex h-[70px] items-center gap-2.5 px-4">
        <span className="size-9 rounded-full bg-muted" />
        <span className="grid flex-1 gap-1.5">
          <span className="h-3 w-[140px] rounded-full bg-muted" />
          <span className="h-2.5 w-24 rounded-full bg-muted" />
        </span>
      </div>
      <div className="h-[48vh] min-h-[240px] max-h-[460px] bg-muted" />
      <div className="flex gap-2 px-4 py-3.5">
        {[52, 78, 64, 90].map((width) => (
          <span key={width} className="h-9 rounded-full bg-muted" style={{ width }} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 px-4 pt-6 min-[520px]:grid-cols-2 min-[520px]:gap-5">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-[1.35rem] border border-foreground/[0.05] bg-card"
          >
            <span className="block h-[180px] bg-muted min-[520px]:h-[160px] sm:h-[180px]" />
            <span className="m-4 block h-3.5 w-[58%] rounded-full bg-muted" />
            <span className="mx-4 mb-4 block h-2.5 w-[40%] rounded-full bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
