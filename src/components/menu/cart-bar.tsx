"use client";

import { ArrowRight, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { useCart } from "@/components/menu/cart-provider";
import { formatCurrency } from "@/lib/currency";

/**
 * Floating cart bar — compact single row on mobile (§3).
 * Portaled into `.guest-app` so restaurant CSS variables still apply.
 */
export function CartBar({ onOpen }: { onOpen: () => void }) {
  const { itemCount, subtotal } = useCart();
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setHost(document.querySelector<HTMLElement>(".guest-app"));
  }, []);

  if (itemCount === 0) return null;

  const bar = (
    <button
      type="button"
      onClick={onOpen}
      className="fixed right-4 bottom-[max(12px,env(safe-area-inset-bottom))] left-4 z-[100] mx-auto flex h-12 max-w-[min(100%,684px)] animate-[cart-bar-in_0.35s_cubic-bezier(0.32,0.72,0,1)_both] items-center gap-2.5 rounded-[14px] border-0 bg-primary px-3 font-semibold text-primary-foreground shadow-[0_12px_28px_-10px_color-mix(in_oklab,var(--primary)_70%,transparent)] transition-transform active:scale-[0.98] sm:h-14 sm:gap-3 sm:px-4"
    >
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-foreground/18 text-[12px] font-bold tabular-nums sm:size-8 sm:text-[13px]">
        {itemCount}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-[13px] sm:text-[15px]">
        <ShoppingBag size={15} className="hidden shrink-0 opacity-80 min-[380px]:inline" aria-hidden />
        <span className="truncate">
          {itemCount} article{itemCount > 1 ? "s" : ""}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-1 text-[13px] font-bold tabular-nums sm:text-[15px]">
        {formatCurrency(subtotal)}
        <ArrowRight size={15} className="opacity-80" aria-hidden />
      </span>
    </button>
  );

  return (
    <>
      <div className="h-16 shrink-0 sm:h-20" aria-hidden />
      {host ? createPortal(bar, host) : bar}
    </>
  );
}
