"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";

import { useCart } from "@/components/menu/cart-provider";
import { formatCurrency } from "@/lib/currency";

/** Floating ink cart bar — spring entrance, glass depth. */
export function CartBar({ onOpen }: { onOpen: () => void }) {
  const { itemCount, subtotal } = useCart();
  if (itemCount === 0) return null;

  return (
    <>
      <div className="h-[80px]" aria-hidden />
      <button
        type="button"
        onClick={onOpen}
        className="fixed bottom-[calc(18px+env(safe-area-inset-bottom))] left-1/2 z-[39] flex min-h-[58px] w-[min(calc(100%-28px),684px)] -translate-x-1/2 animate-[cart-bar-in_0.4s_cubic-bezier(0.32,0.72,0,1)_both] items-center gap-3 rounded-2xl border border-white/10 bg-primary px-3.5 py-2.5 font-semibold text-primary-foreground shadow-[0_18px_40px_-14px_color-mix(in_oklab,var(--primary)_75%,transparent),0_0_0_1px_color-mix(in_oklab,white_8%,transparent)_inset] transition-transform active:scale-[0.98]"
      >
        <span className="grid size-10 min-w-10 place-items-center rounded-xl bg-primary-foreground/15">
          <ShoppingBag size={18} aria-hidden />
        </span>
        <span className="flex min-w-0 flex-1 flex-col items-start text-left leading-tight">
          <span className="text-[11px] font-medium tracking-wide text-primary-foreground/70">
            {itemCount} article{itemCount > 1 ? "s" : ""}
          </span>
          <strong className="truncate text-[15px] tracking-tight">Voir le panier</strong>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary-foreground/12 py-2 pr-2 pl-3 text-[14px] font-bold">
          {formatCurrency(subtotal)}
          <ArrowRight size={16} aria-hidden />
        </span>
      </button>
    </>
  );
}
