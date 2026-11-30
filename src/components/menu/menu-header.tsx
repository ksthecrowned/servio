"use client";

import { Bell, Search, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { brandInitials } from "@/components/menu/scan-screen";
import { GUEST_ICON_BTN } from "@/lib/guest-styles";

/** Glass header — brand + table, search, service bell. */
export function MenuHeader({
  restaurant,
  tableLine,
  badge,
  onBell,
  searchOpen,
  query,
  onSearchOpen,
  onSearchClose,
  onQuery,
}: {
  restaurant: { name: string; logo_url: string | null };
  tableLine: string;
  badge: number;
  onBell: () => void;
  searchOpen: boolean;
  query: string;
  onSearchOpen: () => void;
  onSearchClose: () => void;
  onQuery: (value: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) input.current?.focus();
  }, [searchOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between gap-2 border-b border-foreground/[0.06] bg-background/70 px-3 pl-4 backdrop-blur-xl supports-[backdrop-filter]:bg-background/55">
      {searchOpen ? (
        <div className="flex h-11 flex-1 origin-right animate-[header-search-in_220ms_cubic-bezier(0.2,0.9,0.3,1)_both] items-center gap-2 rounded-full border border-foreground/[0.06] bg-card pl-3.5 text-muted-foreground shadow-[0_8px_24px_-16px_rgba(0,0,0,0.35)]">
          <Search size={18} aria-hidden />
          <input
            ref={input}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && onSearchClose()}
            placeholder="Rechercher un plat…"
            aria-label="Rechercher dans le menu"
            enterKeyHint="search"
            className="min-w-0 flex-1 border-0 bg-transparent text-base text-foreground outline-none"
          />
          <button type="button" className={GUEST_ICON_BTN} onClick={onSearchClose} aria-label="Fermer la recherche">
            <X size={20} />
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="flex min-w-0 items-center gap-2.5 border-0 bg-transparent p-0 text-left text-foreground"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Revenir en haut du menu"
          >
            {restaurant.logo_url ? (
              <img
                src={restaurant.logo_url}
                alt=""
                className="size-9 shrink-0 rounded-full object-cover ring-2 ring-foreground/[0.06]"
              />
            ) : (
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-[family-name:var(--font-display)] text-[13px] font-semibold text-primary-foreground shadow-[0_8px_18px_-10px_color-mix(in_oklab,var(--primary)_70%,transparent)]">
                {brandInitials(restaurant.name)}
              </span>
            )}
            <span className="min-w-0">
              <strong className="block truncate font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.01em] leading-tight">
                {restaurant.name}
              </strong>
              <small className="mt-0.5 block truncate text-[11px] font-medium tracking-wide text-muted-foreground">
                {tableLine}
                <span className="mx-1.5 text-foreground/20">·</span>
                <span className="text-primary">Session active</span>
              </small>
            </span>
          </button>
          <div className="flex shrink-0 gap-0.5">
            <button type="button" className={GUEST_ICON_BTN} onClick={onSearchOpen} aria-label="Rechercher un plat">
              <Search size={20} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className={GUEST_ICON_BTN}
              onClick={onBell}
              aria-label={badge > 0 ? `Service et suivi, ${badge} en cours` : "Service et suivi"}
            >
              <Bell size={20} strokeWidth={1.75} />
              {badge > 0 ? (
                <b className="absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-destructive px-1 text-[10px] font-extrabold text-destructive-foreground shadow-[0_0_0_2px_var(--background)] animate-[guest-soft-pulse_1.8s_ease_infinite]">
                  {badge}
                </b>
              ) : null}
            </button>
          </div>
        </>
      )}
    </header>
  );
}
