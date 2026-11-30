"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { useCart } from "@/components/menu/cart-provider";
import { formatCurrency } from "@/lib/currency";

/** Floating cart CTA — portaled to body so it stays visible on mobile. */
export function CartBar({ onOpen }: { onOpen: () => void }) {
  const { itemCount, subtotal } = useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (itemCount === 0) return null;

  const bar = (
    <button
      type="button"
      onClick={onOpen}
      className="fixed inset-x-3 bottom-[max(16px,env(safe-area-inset-bottom))] z-[100] mx-auto flex min-h-[56px] w-auto max-w-[684px] animate-[cart-bar-in_0.4s_cubic-bezier(0.32,0.72,0,1)_both] items-center gap-3 rounded-2xl border border-white/15 bg-primary px-3 py-2.5 font-semibold text-primary-foreground shadow-[0_18px_40px_-12px_color-mix(in_oklab,var(--primary)_80%,transparent)] transition-transform active:scale-[0.98] sm:inset-x-4"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-foreground/15">
        <ShoppingBag size={18} aria-hidden />
        <span className="sr-only">{itemCount} articles</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start text-left leading-tight">
        <span className="text-[11px] font-medium tracking-wide text-primary-foreground/70">
          {itemCount} article{itemCount > 1 ? "s" : ""}
        </span>
        <strong className="truncate text-[15px] tracking-tight">Voir le panier</strong>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary-foreground/15 py-2 pr-2 pl-3 text-[13px] font-bold sm:text-[14px]">
        {formatCurrency(subtotal)}
        <ArrowRight size={16} aria-hidden />
      </span>
    </button>
  );

  return (
    <>
      {/* Keeps the last dishes above the floating bar while scrolling. */}
      <div className="h-[88px] shrink-0" aria-hidden />
      {mounted ? createPortal(bar, document.body) : bar}
    </>
  );
}
