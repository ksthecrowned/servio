"use client";

import { AlertTriangle, Plus, Star } from "lucide-react";
import { useState } from "react";

import type { MenuItemForCart } from "@/lib/cart-types";
import { formatCurrency } from "@/lib/currency";
import { GUEST_CARD } from "@/lib/guest-styles";
import { cn } from "@/lib/utils";

/** Editorial dish card — 1 col mobile, 2 cols from ~520px. */
export function DishCard({
  dish,
  onOpen,
  onQuickAdd,
  index = 0,
}: {
  dish: MenuItemForCart;
  onOpen: () => void;
  onQuickAdd: () => void;
  index?: number;
}) {
  const [pressed, setPressed] = useState(0);
  const delay = Math.min(index, 4);

  return (
    <article
      className={cn(
        GUEST_CARD,
        "flex h-full flex-col overflow-visible reveal",
        delay > 0 && `reveal-delay-${delay}`,
        !dish.is_available && "opacity-80",
      )}
    >
      <div className="relative aspect-4/3 bg-muted">
        <button
          type="button"
          className="absolute inset-0 overflow-hidden rounded-t-[1.35rem] border-0 bg-transparent p-0"
          onClick={onOpen}
          aria-label={`Voir ${dish.name}`}
        >
          {dish.image_url ? (
            <img
              src={dish.image_url}
              alt=""
              loading="lazy"
              className={cn(
                "size-full object-cover transition-transform duration-500 ease-out group-active:scale-[1.03]",
                !dish.is_available && "grayscale",
              )}
            />
          ) : (
            <span
              className={cn(
                "block size-full bg-[linear-gradient(145deg,var(--muted),color-mix(in_oklab,var(--primary)_18%,var(--muted)))]",
                !dish.is_available && "grayscale",
              )}
            />
          )}
          <span className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-black/25 to-transparent" />
        </button>

        {!dish.is_available ? (
          <span className="pointer-events-none absolute top-3 left-3 z-1 rounded-full bg-foreground/80 px-2.5 py-1 text-[10px] font-bold tracking-wide text-background uppercase backdrop-blur-sm">
            Indisponible
          </span>
        ) : dish.is_bestseller ? (
          <span className="dish-badge pointer-events-none z-1 border border-border/70 bg-[color-mix(in_oklab,var(--card)_92%,transparent)] text-[10px] tracking-wide uppercase backdrop-blur-sm">
            <Star size={11} fill="currentColor" aria-hidden /> Populaire
          </span>
        ) : null}

        {dish.allergens.length > 0 ? (
          <span
            className="pointer-events-none absolute top-3 right-3 z-1 grid size-7 place-items-center rounded-full border border-border/70 bg-[color-mix(in_oklab,var(--card)_92%,transparent)] text-amber-700 shadow-sm backdrop-blur-sm dark:text-amber-300"
            title="Contient des allergènes"
            aria-label="Contient des allergènes"
          >
            <AlertTriangle size={13} strokeWidth={2.25} aria-hidden />
          </span>
        ) : null}

        {dish.is_available ? (
          <button
            key={pressed}
            type="button"
            className={cn(
              "absolute right-3 bottom-0 z-2 grid size-10 translate-y-1/2 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_2px_8px_-2px_color-mix(in_oklab,var(--primary)_40%,transparent)] ring-[3px] ring-card transition-transform min-[520px]:size-9 sm:size-10",
              pressed ? "animate-[add-press_150ms_ease]" : "hover:scale-105",
            )}
            onClick={() => {
              setPressed((count) => count + 1);
              onQuickAdd();
            }}
            aria-label={`Ajouter ${dish.name} au panier`}
          >
            <Plus size={20} strokeWidth={2.25} />
          </button>
        ) : null}
      </div>

      <button
        type="button"
        className="grid flex-1 gap-1.5 border-0 bg-transparent px-3.5 pt-5 pb-3.5 text-left text-inherit min-[520px]:px-3 min-[520px]:pt-4 sm:px-4"
        onClick={onOpen}
      >
        <strong className="font-display text-[16px] font-semibold leading-snug tracking-[-0.015em] min-[520px]:text-[15px] sm:text-[17px]">
          {dish.name}
        </strong>
        {dish.description ? (
          <em className="line-clamp-2 text-[13px] leading-snug not-italic text-muted-foreground">{dish.description}</em>
        ) : null}
        <b
          className={cn(
            "mt-auto pt-1 text-[14px] font-bold tracking-tight text-copper min-[520px]:text-[13px] sm:text-[15px]",
            !dish.is_available && "text-muted-foreground",
          )}
        >
          {formatCurrency(dish.base_price)}
        </b>
      </button>
    </article>
  );
}

/** Immersive featured card for the horizontal “Sélection du moment”. */
export function FeaturedCard({ dish, onOpen }: { dish: MenuItemForCart; onOpen: () => void }) {
  return (
    <button
      type="button"
      className="group relative h-55 snap-start overflow-hidden rounded-[1.35rem] border-0 bg-muted p-0 text-left text-white shadow-[0_4px_16px_-8px_rgba(0,0,0,0.35)] transition-transform duration-300 active:scale-[0.985]"
      onClick={onOpen}
    >
      {dish.image_url ? (
        <img
          src={dish.image_url}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      ) : (
        <span className="block size-full bg-[linear-gradient(145deg,var(--primary),color-mix(in_oklab,var(--copper)_40%,var(--primary)))]" />
      )}
      <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgba(8,10,18,0.85)_100%)]" />
      <span className="absolute inset-x-4 bottom-4 z-1 flex items-end justify-between gap-3">
        <strong className="font-display text-[18px] font-semibold leading-snug tracking-[-0.015em]">
          {dish.name}
        </strong>
        <em className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[13px] font-bold not-italic backdrop-blur-md">
          {formatCurrency(dish.base_price)}
        </em>
      </span>
    </button>
  );
}
