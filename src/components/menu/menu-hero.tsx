import { Star } from "lucide-react";

import { brandInitials } from "@/components/menu/scan-screen";
import { cn } from "@/lib/utils";

/** Cinematic restaurant cover — brand-first, food atmosphere. */
export function MenuHero({
  restaurant,
  subtitle,
  rating,
}: {
  restaurant: { name: string; cover_image_url: string | null; logo_url?: string | null };
  subtitle: string;
  rating: number | null;
}) {
  const hasCover = Boolean(restaurant.cover_image_url);

  return (
    <section
      className={cn(
        "relative isolate h-[48vh] min-h-[240px] max-h-[460px] overflow-hidden",
        hasCover ? "bg-foreground text-white" : "bg-primary text-primary-foreground",
      )}
    >
      {hasCover ? (
        <img
          src={restaurant.cover_image_url!}
          alt=""
          className="absolute inset-0 size-full object-cover animate-[guest-hero-ken_1.4s_cubic-bezier(0.22,1,0.36,1)_both]"
        />
      ) : (
        <>
          <div
            className="absolute inset-0 opacity-40"
            style={{
              background:
                "radial-gradient(ellipse at 30% 20%, color-mix(in oklab, white 22%, transparent), transparent 50%), radial-gradient(ellipse at 80% 80%, color-mix(in oklab, black 25%, transparent), transparent 45%)",
            }}
            aria-hidden
          />
          <span
            className="absolute inset-0 grid place-items-center pb-16 font-[family-name:var(--font-display)] text-[clamp(4.5rem,18vw,7rem)] font-semibold tracking-[-0.04em] opacity-25"
            aria-hidden
          >
            {brandInitials(restaurant.name)}
          </span>
        </>
      )}

      {/* Dual wash: keep type readable without flattening the photo. */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,10,18,0.15)_0%,transparent_28%,transparent_42%,rgba(8,10,18,0.78)_100%)]"
        aria-hidden
      />

      <div className="absolute inset-x-0 bottom-0 z-[1] flex items-end justify-between gap-4 p-5 pb-6">
        <div className="min-w-0 reveal">
          {(restaurant.logo_url || !hasCover) && (
            <div className="mb-3 flex items-center gap-2.5">
              {restaurant.logo_url ? (
                <img
                  src={restaurant.logo_url}
                  alt=""
                  className="size-11 rounded-full border border-white/25 object-cover shadow-[0_8px_24px_-10px_rgba(0,0,0,0.6)]"
                />
              ) : null}
              <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] text-white/85 uppercase backdrop-blur-md">
                Menu digital
              </span>
            </div>
          )}
          <h1 className="m-0 max-w-[16ch] font-[family-name:var(--font-display)] text-[clamp(1.85rem,6.5vw,2.35rem)] leading-[1.05] font-semibold tracking-[-0.02em] text-balance">
            {restaurant.name}
          </h1>
          <p className="mt-2 mb-0 text-[13px] font-medium tracking-wide text-white/75">{subtitle}</p>
        </div>

        {rating !== null ? (
          <span
            className="reveal reveal-delay-2 flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[13px] font-bold text-white backdrop-blur-md"
            aria-label={`Note moyenne ${rating} sur 5`}
          >
            <Star size={13} fill="currentColor" className="text-[var(--copper)]" aria-hidden />
            {rating.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
          </span>
        ) : null}
      </div>
    </section>
  );
}
