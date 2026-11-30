"use client";

import { Plus, Star } from "lucide-react";
import { useState } from "react";

import type { MenuItemForCart } from "@/lib/cart-types";
import { formatCurrency } from "@/lib/currency";

/** Menu card (§4): large photo, quick "+" to add, tap anywhere else for details. */
export function DishCard({
  dish,
  onOpen,
  onQuickAdd,
}: {
  dish: MenuItemForCart;
  onOpen: () => void;
  onQuickAdd: () => void;
}) {
  const [pressed, setPressed] = useState(0);

  return (
    <article className={`dish-card ${dish.is_available ? "" : "unavailable"}`}>
      <button type="button" className="dish-card-open" onClick={onOpen} aria-label={`Voir ${dish.name}`}>
        <span className="dish-card-media">
          {dish.image_url ? <img src={dish.image_url} alt="" loading="lazy" /> : <span className="dish-card-placeholder" />}
          {!dish.is_available ? (
            <span className="dish-badge muted">Indisponible</span>
          ) : dish.is_bestseller ? (
            <span className="dish-badge">
              <Star size={11} fill="currentColor" aria-hidden /> Populaire
            </span>
          ) : null}
        </span>
        <span className="dish-card-body">
          <strong>{dish.name}</strong>
          {dish.description ? <em>{dish.description}</em> : null}
          <b>{formatCurrency(dish.base_price)}</b>
        </span>
      </button>
      {dish.is_available ? (
        <button
          key={pressed}
          type="button"
          className={`dish-card-add ${pressed ? "pressed" : ""}`}
          onClick={() => {
            setPressed((count) => count + 1);
            onQuickAdd();
          }}
          aria-label={`Ajouter ${dish.name} au panier`}
        >
          <Plus size={20} />
        </button>
      ) : null}
    </article>
  );
}

/** "Sélection du moment" card: full-bleed photo with name and price on it. */
export function FeaturedCard({ dish, onOpen }: { dish: MenuItemForCart; onOpen: () => void }) {
  return (
    <button type="button" className="featured-card" onClick={onOpen}>
      {dish.image_url ? <img src={dish.image_url} alt="" loading="lazy" /> : <span className="dish-card-placeholder" />}
      <span className="featured-card-caption">
        <strong>{dish.name}</strong>
        <em>{formatCurrency(dish.base_price)}</em>
      </span>
    </button>
  );
}
