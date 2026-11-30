"use client";

import { Check, MessageCircleQuestion, Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";

import { BottomSheet } from "@/components/menu/bottom-sheet";
import { useCart } from "@/components/menu/cart-provider";
import type { MenuItemForCart } from "@/lib/cart-types";
import { formatCurrency } from "@/lib/currency";
import { GUEST_CTA, GUEST_CTA_SECONDARY, GUEST_TEXTAREA } from "@/lib/guest-styles";
import { cn } from "@/lib/utils";

const MAX_QUANTITY = 50;

type Dish = MenuItemForCart & { categoryName: string };

/** Dish detail bottom sheet (§5). */
export function DishSheet({
  dish,
  open,
  onClose,
  onAdded,
  onAsk,
}: {
  dish: Dish | null;
  open: boolean;
  onClose: () => void;
  onAdded: () => void;
  onAsk?: () => void;
}) {
  return (
    <BottomSheet open={open && Boolean(dish)} onClose={onClose}>
      {dish ? (
        <DishSheetBody key={dish.id} dish={dish} onAdded={onAdded} onAsk={onAsk} onClose={onClose} />
      ) : null}
    </BottomSheet>
  );
}

function DishSheetBody({
  dish,
  onAdded,
  onAsk,
  onClose,
}: {
  dish: Dish;
  onAdded: () => void;
  onAsk?: () => void;
  onClose: () => void;
}) {
  const { addLine } = useCart();
  const defaultVariant = dish.menu_variants.find((v) => v.is_default) ?? dish.menu_variants[0];
  const [variantId, setVariantId] = useState<string | null>(defaultVariant?.id ?? null);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState("");

  const variant = dish.menu_variants.find((v) => v.id === variantId) ?? null;
  const unitPrice = variant ? variant.price : dish.base_price;
  const addons = dish.menu_addons.filter((a) => addonIds.includes(a.id));
  const total = (unitPrice + addons.reduce((sum, a) => sum + a.price, 0)) * quantity;

  function toggleAddon(id: string) {
    setAddonIds((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  }

  function add() {
    addLine({
      itemId: dish.id,
      itemName: dish.name,
      isVeg: dish.is_veg,
      variantId: variant?.id ?? null,
      variantName: variant?.name ?? null,
      unitPrice,
      addons: addons.map(({ id, name, price }) => ({ id, name, price })),
      quantity,
      specialInstructions: instructions.trim(),
    });
    onAdded();
    onClose();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="relative h-60 w-full overflow-hidden bg-muted">
          {dish.image_url ? (
            <img src={dish.image_url} alt="" className="size-full object-cover" />
          ) : null}
        </div>
        <div className="space-y-5 px-5 py-5">
          <div>
            <p className="mb-1 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              {dish.categoryName}
            </p>
            <h2 className="m-0 font-display text-[28px] font-bold leading-tight">
              {dish.name}
            </h2>
            <div className="mt-2 flex items-center justify-between gap-3">
              <strong className="text-base font-bold text-primary">{formatCurrency(dish.base_price)}</strong>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-bold",
                  dish.is_available ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                )}
              >
                {dish.is_available ? "Disponible ✓" : "Indisponible"}
              </span>
            </div>
            {dish.description ? (
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{dish.description}</p>
            ) : null}
          </div>

          {dish.allergens.length > 0 || dish.ingredients ? (
            <section>
              <h3 className="mb-2 text-sm font-bold">Composition</h3>
              {dish.allergens.length > 0 ? (
                <ul className="mb-2 flex flex-wrap gap-1.5" aria-label="Allergènes">
                  {dish.allergens.map((allergen) => (
                    <li
                      key={allergen.id}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:text-amber-200"
                    >
                      <span aria-hidden>{allergen.icon ?? "⚠️"}</span>
                      {allergen.name}
                    </li>
                  ))}
                </ul>
              ) : null}
              {dish.ingredients ? (
                <p className="m-0 text-[13px] leading-relaxed text-muted-foreground">{dish.ingredients}</p>
              ) : null}
            </section>
          ) : null}

          {dish.is_available && dish.menu_variants.length > 0 ? (
            <section>
              <h3 className="mb-2 text-sm font-bold">Taille</h3>
              <div className="grid gap-2">
                {dish.menu_variants.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    className={cn(
                      "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                      option.id === variantId
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-foreground/20",
                    )}
                    onClick={() => setVariantId(option.id)}
                    aria-pressed={option.id === variantId}
                  >
                    <span className="flex-1 font-semibold">{option.name}</span>
                    <small className="text-muted-foreground">{formatCurrency(option.price)}</small>
                    <span
                      className={cn(
                        "grid size-5 place-items-center rounded-full border",
                        option.id === variantId ? "border-primary bg-primary text-primary-foreground" : "border-border",
                      )}
                    >
                      {option.id === variantId ? <Check size={12} /> : null}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {dish.is_available && dish.menu_addons.length > 0 ? (
            <section>
              <h3 className="mb-2 text-sm font-bold">Suppléments</h3>
              <div className="grid gap-2">
                {dish.menu_addons.map((addon) => {
                  const selected = addonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      className={cn(
                        "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                        selected ? "border-primary bg-primary/5" : "border-border hover:border-foreground/20",
                      )}
                      onClick={() => toggleAddon(addon.id)}
                      aria-pressed={selected}
                    >
                      <span className="flex-1 font-semibold">{addon.name}</span>
                      <small className="text-muted-foreground">+ {formatCurrency(addon.price)}</small>
                      <span
                        className={cn(
                          "grid size-5 place-items-center rounded-md border",
                          selected ? "border-primary bg-primary text-primary-foreground" : "border-border",
                        )}
                      >
                        {selected ? <Check size={12} /> : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {dish.is_available ? (
            <label className="block text-sm font-semibold">
              Instructions (optionnel)
              <textarea
                className={cn(GUEST_TEXTAREA, "mt-2 font-normal")}
                value={instructions}
                maxLength={300}
                onChange={(event) => setInstructions(event.target.value)}
                placeholder="Ex. : sans oignons, peu épicé…"
              />
            </label>
          ) : null}

          {onAsk ? (
            <button type="button" className={GUEST_CTA_SECONDARY} onClick={onAsk}>
              <MessageCircleQuestion size={18} /> Poser une question au serveur
            </button>
          ) : null}
        </div>
      </div>

      {dish.is_available ? (
        <div className="flex shrink-0 items-center gap-3 border-t border-border/70 bg-card px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-1 rounded-full border border-border bg-muted/60 p-1" role="group" aria-label="Quantité">
            <button
              type="button"
              className="grid size-9 place-items-center rounded-full hover:bg-background"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Retirer un"
            >
              <Minus size={16} />
            </button>
            <span className="min-w-7 text-center text-sm font-bold" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              className="grid size-9 place-items-center rounded-full hover:bg-background disabled:opacity-40"
              onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
              disabled={quantity >= MAX_QUANTITY}
              aria-label="Ajouter un"
            >
              <Plus size={16} />
            </button>
          </div>
          <button type="button" className={cn(GUEST_CTA, "min-h-13 flex-1 rounded-[10px]")} onClick={add}>
            <ShoppingBag size={18} /> Ajouter · {formatCurrency(total)}
          </button>
        </div>
      ) : null}
    </div>
  );
}
