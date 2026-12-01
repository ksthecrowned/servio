"use client";

import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { getMenuForStaffOrder, placeStaffOrder, type MenuCategory } from "@/app/actions/orders";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type CartLine = { itemId: string; itemName: string; variantId: string | null; variantName: string | null; unitPrice: number; quantity: number };

function formatPrice(cents: number) {
  return new Intl.NumberFormat("fr-FR", { style: "decimal", maximumFractionDigits: 0 }).format(cents) + " XAF";
}

export function StaffOrderSheet({
  tableId,
  tableLabel,
  onClose,
  onOrdered,
}: {
  tableId: string;
  tableLabel: string;
  onClose: () => void;
  onOrdered: (orderNumber: number) => void;
}) {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    void getMenuForStaffOrder().then((data) => {
      setCategories(data);
      setLoading(false);
    });
  }, []);

  function addItem(item: MenuCategory["items"][number], variant: MenuCategory["items"][number]["variants"][number] | null) {
    const variantId = variant?.id ?? null;
    const unitPrice = variant ? variant.price : item.base_price;
    setCart((prev) => {
      const existing = prev.find((l) => l.itemId === item.id && l.variantId === variantId);
      if (existing) {
        return prev.map((l) =>
          l.itemId === item.id && l.variantId === variantId
            ? { ...l, quantity: l.quantity + 1 }
            : l,
        );
      }
      return [
        ...prev,
        {
          itemId: item.id,
          itemName: item.name,
          variantId,
          variantName: variant?.name ?? null,
          unitPrice,
          quantity: 1,
        },
      ];
    });
  }

  function removeItem(itemId: string, variantId: string | null) {
    setCart((prev) =>
      prev
        .map((l) =>
          l.itemId === itemId && l.variantId === variantId
            ? { ...l, quantity: l.quantity - 1 }
            : l,
        )
        .filter((l) => l.quantity > 0),
    );
  }

  function qtyOf(itemId: string, variantId: string | null) {
    return cart.find((l) => l.itemId === itemId && l.variantId === variantId)?.quantity ?? 0;
  }

  const totalQty = cart.reduce((sum, l) => sum + l.quantity, 0);

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await placeStaffOrder(
        tableId,
        cart.map((l) => ({ itemId: l.itemId, variantId: l.variantId, quantity: l.quantity })),
      );
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setCart([]);
      onOrdered(result.orderNumber);
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <div className="flex items-center justify-between border-b p-4">
        <div>
          <p className="font-semibold">Prendre commande</p>
          <p className="text-sm text-muted-foreground">Table {tableLabel}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose}>
          <X className="size-5" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <p className="text-sm text-muted-foreground">Chargement du menu…</p>
        ) : categories.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun article disponible.</p>
        ) : (
          <div className="flex flex-col gap-6">
            {categories.map((cat) => (
              <section key={cat.id}>
                <h3 className="mb-2 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  {cat.name}
                </h3>
                <div className="flex flex-col gap-2">
                  {cat.items.map((item) => {
                    const hasVariants = item.variants.length > 0;
                    if (hasVariants) {
                      return item.variants.map((variant) => {
                        const qty = qtyOf(item.id, variant.id);
                        const price = variant.price;
                        return (
                          <div key={`${item.id}-${variant.id}`} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium leading-tight">{item.name}</p>
                              <p className="text-xs text-muted-foreground">{variant.name} · {formatPrice(price)}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {qty > 0 && (
                                <>
                                  <Button size="icon" variant="outline" className="size-7" onClick={() => removeItem(item.id, variant.id)}>
                                    <Minus className="size-3" />
                                  </Button>
                                  <span className="w-5 text-center text-sm font-medium">{qty}</span>
                                </>
                              )}
                              <Button size="icon" variant="outline" className="size-7" onClick={() => addItem(item, variant)}>
                                <Plus className="size-3" />
                              </Button>
                            </div>
                          </div>
                        );
                      });
                    }
                    const qty = qtyOf(item.id, null);
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium leading-tight">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{formatPrice(item.base_price)}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {qty > 0 && (
                            <>
                              <Button size="icon" variant="outline" className="size-7" onClick={() => removeItem(item.id, null)}>
                                <Minus className="size-3" />
                              </Button>
                              <span className="w-5 text-center text-sm font-medium">{qty}</span>
                            </>
                          )}
                          <Button size="icon" variant="outline" className="size-7" onClick={() => addItem(item, null)}>
                            <Plus className="size-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="border-t px-4 py-2">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <div className="border-t p-4">
        <Button
          className="w-full gap-2"
          disabled={totalQty === 0 || isPending}
          onClick={submit}
        >
          <ShoppingBag className="size-4" />
          {isPending
            ? "Envoi en cours…"
            : totalQty > 0
              ? `Envoyer la commande · ${totalQty} article${totalQty > 1 ? "s" : ""}`
              : "Sélectionnez des articles"}
          {totalQty > 0 && <Badge variant="secondary" className="ml-auto">{totalQty}</Badge>}
        </Button>
      </div>
    </div>
  );
}
