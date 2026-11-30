"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { placeOrder } from "@/app/actions/orders";
import { BottomSheet } from "@/components/menu/bottom-sheet";
import { useCart } from "@/components/menu/cart-provider";
import { lineTotal } from "@/lib/cart-types";
import { formatCurrency } from "@/lib/currency";
import { GUEST_CTA, GUEST_CTA_GHOST, GUEST_INPUT } from "@/lib/guest-styles";
import { cn } from "@/lib/utils";

const MAX_QUANTITY = 50;

/** Cart bottom sheet (§6). Success closes the sheet and empties the cart. */
export function CartSheet({
  open,
  onClose,
  restaurantSlug,
  branchSlug,
  tableId,
  onOrdered,
}: {
  open: boolean;
  onClose: () => void;
  restaurantSlug: string;
  branchSlug: string;
  tableId: string;
  onOrdered: (orderId: string) => void;
}) {
  const { lines, updateQuantity, removeLine, clear, subtotal, itemCount } = useCart();
  const [couponCode, setCouponCode] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await placeOrder({
        restaurantSlug,
        branchSlug,
        tableId,
        lines: lines.map((line) => ({
          itemId: line.itemId,
          variantId: line.variantId,
          addonIds: line.addons.map((addon) => addon.id),
          quantity: line.quantity,
          specialInstructions: line.specialInstructions,
        })),
        couponCode: couponCode.trim() || undefined,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
      });

      if ("error" in result) {
        setError(result.error);
        return;
      }

      clear();
      onClose();
      onOrdered(result.orderId);
    });
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="Votre commande">
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-4">
          <p className="-mt-1 text-sm text-muted-foreground">
            {itemCount} article{itemCount > 1 ? "s" : ""}
          </p>

          {lines.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">
              <p className="font-[family-name:var(--font-display)] text-xl font-bold text-foreground">Panier vide</p>
              <p className="mt-1 text-sm">Ajoutez des plats depuis le menu.</p>
            </div>
          ) : (
            <div className="divide-y divide-border border-t border-border">
              {lines.map((line) => (
                <article key={line.key} className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 py-4">
                  <div className="space-y-0.5">
                    <strong className="text-sm font-semibold">
                      {line.itemName}
                      {line.variantName ? ` · ${line.variantName}` : ""}
                    </strong>
                    {line.addons.length > 0 ? (
                      <small className="block text-xs text-muted-foreground">
                        + {line.addons.map((a) => a.name).join(", ")}
                      </small>
                    ) : null}
                    {line.specialInstructions ? (
                      <em className="block text-xs text-muted-foreground">« {line.specialInstructions} »</em>
                    ) : null}
                  </div>
                  <b className="text-sm font-bold text-primary whitespace-nowrap">{formatCurrency(lineTotal(line))}</b>
                  <div className="col-span-2 flex items-center justify-between">
                    <div className="flex items-center gap-1 rounded-full border border-border bg-muted/60 p-1">
                      <button
                        type="button"
                        className="grid size-8 place-items-center rounded-full hover:bg-background"
                        onClick={() => updateQuantity(line.key, line.quantity - 1)}
                        aria-label="Retirer un"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="min-w-6 text-center text-sm font-bold">{line.quantity}</span>
                      <button
                        type="button"
                        className="grid size-8 place-items-center rounded-full hover:bg-background disabled:opacity-40"
                        onClick={() => updateQuantity(line.key, Math.min(MAX_QUANTITY, line.quantity + 1))}
                        disabled={line.quantity >= MAX_QUANTITY}
                        aria-label="Ajouter un"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive"
                      onClick={() => removeLine(line.key)}
                      aria-label={`Retirer ${line.itemName}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {lines.length > 0 ? (
            <>
              <button type="button" className={GUEST_CTA_GHOST} onClick={onClose}>
                Ajouter d&apos;autres plats
              </button>

              <div className="space-y-3">
                <label className="block text-sm font-semibold">
                  Code promo (optionnel)
                  <input
                    className={cn(GUEST_INPUT, "mt-1.5 font-normal")}
                    value={couponCode}
                    onChange={(event) => setCouponCode(event.target.value)}
                    placeholder="Ex. MIDI20"
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Votre nom (optionnel)
                  <input
                    className={cn(GUEST_INPUT, "mt-1.5 font-normal")}
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    autoComplete="name"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Téléphone (optionnel)
                  <input
                    className={cn(GUEST_INPUT, "mt-1.5 font-normal")}
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="6 90 00 00 00"
                  />
                </label>
              </div>

              <div className="flex items-baseline justify-between pt-1 font-bold">
                <span>Sous-total</span>
                <strong className="text-xl text-primary">{formatCurrency(subtotal)}</strong>
              </div>
            </>
          ) : null}

          {error ? (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        {lines.length > 0 ? (
          <div className="shrink-0 border-t border-border/70 bg-card px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            <button type="button" className={cn(GUEST_CTA, "min-h-[52px]")} onClick={submit} disabled={isPending}>
              {isPending ? "Envoi en cuisine…" : `Commander · ${formatCurrency(subtotal)}`}
            </button>
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}
