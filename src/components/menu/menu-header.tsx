"use client";

import { Bell, Search, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { brandInitials } from "@/components/menu/scan-screen";
import { ThemeToggle } from "@/components/theme-toggle";
import { GUEST_ICON_BTN } from "@/lib/guest-styles";

/** Compact glass header — fits small phones without crowding. */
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
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-foreground/[0.06] bg-background/75 px-2.5 pl-3 backdrop-blur-xl sm:h-[70px] sm:px-3 sm:pl-4 supports-[backdrop-filter]:bg-background/55">
      {searchOpen ? (
        <div className="flex h-10 flex-1 items-center gap-2 rounded-full border border-foreground/[0.06] bg-card pl-3 text-muted-foreground sm:h-11 sm:pl-3.5">
          <Search size={17} aria-hidden />
          <input
            ref={input}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && onSearchClose()}
            placeholder="Rechercher…"
            aria-label="Rechercher dans le menu"
            enterKeyHint="search"
            className="min-w-0 flex-1 border-0 bg-transparent text-base text-foreground outline-none"
          />
          <button type="button" className={GUEST_ICON_BTN} onClick={onSearchClose} aria-label="Fermer la recherche">
            <X size={18} />
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="flex min-w-0 items-center gap-2 border-0 bg-transparent p-0 text-left text-foreground sm:gap-2.5"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Revenir en haut du menu"
          >
            {restaurant.logo_url ? (
              <img
                src={restaurant.logo_url}
                alt=""
                className="size-8 shrink-0 rounded-full object-cover ring-2 ring-foreground/[0.06] sm:size-9"
              />
            ) : (
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary font-[family-name:var(--font-display)] text-xs font-semibold text-primary-foreground sm:size-9 sm:text-[13px]">
                {brandInitials(restaurant.name)}
              </span>
            )}
            <span className="min-w-0">
              <strong className="block truncate font-[family-name:var(--font-display)] text-sm font-semibold tracking-[-0.01em] leading-tight sm:text-[15px]">
                {restaurant.name}
              </strong>
              <small className="mt-0.5 block truncate text-[10px] font-medium tracking-wide text-muted-foreground sm:text-[11px]">
                {tableLine}
                <span className="mx-1 text-foreground/20">·</span>
                <span className="text-primary">Active</span>
              </small>
            </span>
          </button>
          <div className="flex shrink-0 items-center">
            <ThemeToggle />
            <button type="button" className={GUEST_ICON_BTN} onClick={onSearchOpen} aria-label="Rechercher un plat">
              <Search size={18} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              className={GUEST_ICON_BTN}
              onClick={onBell}
              aria-label={badge > 0 ? `Service et suivi, ${badge} en cours` : "Service et suivi"}
            >
              <Bell size={18} strokeWidth={1.75} />
              {badge > 0 ? (
                <b className="absolute top-0.5 right-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-destructive px-1 text-[9px] font-extrabold text-destructive-foreground shadow-[0_0_0_2px_var(--background)]">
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
