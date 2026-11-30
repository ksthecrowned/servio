"use client";

import { Bell, Search, X } from "lucide-react";
import { useEffect, useRef } from "react";

import { brandInitials } from "@/components/menu/scan-screen";

/** Fixed header (§3): brand + table on the left, search and service bell on the right. */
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
    <header className="menu-header">
      {searchOpen ? (
        <div className="header-search">
          <Search size={18} aria-hidden />
          <input
            ref={input}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && onSearchClose()}
            placeholder="Rechercher un plat, un ingrédient…"
            aria-label="Rechercher dans le menu"
            enterKeyHint="search"
          />
          <button type="button" className="header-icon" onClick={onSearchClose} aria-label="Fermer la recherche">
            <X size={20} />
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="header-brand"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Revenir en haut du menu"
          >
            {restaurant.logo_url ? (
              <img src={restaurant.logo_url} alt="" className="header-logo" />
            ) : (
              <span className="header-logo header-initials">{brandInitials(restaurant.name)}</span>
            )}
            <span>
              <strong>{restaurant.name}</strong>
              <small>{tableLine} · Session active</small>
            </span>
          </button>
          <div className="header-actions">
            <button type="button" className="header-icon" onClick={onSearchOpen} aria-label="Rechercher un plat">
              <Search size={20} />
            </button>
            <button
              type="button"
              className="header-icon"
              onClick={onBell}
              aria-label={badge > 0 ? `Service et suivi, ${badge} en cours` : "Service et suivi"}
            >
              <Bell size={20} />
              {badge > 0 ? <b className="header-badge">{badge}</b> : null}
            </button>
          </div>
        </>
      )}
    </header>
  );
}
