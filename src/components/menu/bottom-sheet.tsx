"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { GUEST_SHEET_HANDLE } from "@/lib/guest-styles";
import { cn } from "@/lib/utils";

/**
 * Reusable bottom sheet (§5): spring-ish slide-up, swipe-to-close, dimmed backdrop.
 * Keeps the menu underneath visible.
 */
export function BottomSheet({
  open,
  onClose,
  children,
  title,
  className,
  maxHeight = "85vh",
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  className?: string;
  maxHeight?: string;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const [visible, setVisible] = useState(open);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    if (open) {
      setVisible(true);
      const frame = requestAnimationFrame(() => setEntered(true));
      return () => cancelAnimationFrame(frame);
    }
    setEntered(false);
    const timer = setTimeout(() => setVisible(false), 220);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="presentation">
      <button
        type="button"
        aria-label="Fermer"
        className={cn(
          "absolute inset-0 bg-black/45 transition-opacity duration-220",
          entered ? "opacity-100" : "opacity-0",
        )}
        onClick={onClose}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className={cn(
          "relative z-10 flex w-full max-w-[720px] flex-col rounded-t-[1.75rem] border border-foreground/[0.06] bg-card/95 shadow-[0_-20px_50px_-20px_rgba(0,0,0,0.4)] backdrop-blur-xl transition-transform duration-220 ease-out",
          entered && dragY === 0 ? "translate-y-0" : "",
          !entered ? "translate-y-full" : "",
          className,
        )}
        style={{
          maxHeight,
          transform: entered ? `translateY(${dragY}px)` : undefined,
          transitionTimingFunction: entered && dragY === 0 ? "cubic-bezier(0.32, 0.72, 0, 1)" : undefined,
          transitionDuration: dragY > 0 ? "0ms" : undefined,
        }}
        onTouchStart={(event) => {
          startY.current = event.touches[0]?.clientY ?? null;
        }}
        onTouchMove={(event) => {
          if (startY.current == null) return;
          const delta = (event.touches[0]?.clientY ?? startY.current) - startY.current;
          if (delta > 0) setDragY(delta);
        }}
        onTouchEnd={() => {
          if (dragY > 100) onClose();
          setDragY(0);
          startY.current = null;
        }}
      >
        <div className={GUEST_SHEET_HANDLE} aria-hidden />
        {title ? (
          <h2
            id={titleId}
            className="px-5 pb-2 pt-1 font-[family-name:var(--font-display)] text-[1.35rem] font-semibold tracking-[-0.02em]"
          >
            {title}
          </h2>
        ) : null}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </div>
  );
}
