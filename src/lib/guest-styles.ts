/**
 * Guest menu design system — "Ink & Porcelain"
 * Cool porcelain surfaces, ink primary, copper highlights, Fraunces display.
 */

export const GUEST_CARD =
  "group relative overflow-hidden rounded-[1.35rem] border border-[color-mix(in_oklab,var(--foreground)_7%,transparent)] bg-card shadow-[0_1px_1px_color-mix(in_oklab,var(--foreground)_4%,transparent),0_12px_32px_-18px_color-mix(in_oklab,var(--foreground)_28%,transparent)] transition-[transform,box-shadow] duration-300 ease-out active:scale-[0.985]";

export const GUEST_CTA =
  "inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-[15px] font-semibold tracking-[-0.01em] text-primary-foreground shadow-[0_14px_34px_-14px_color-mix(in_oklab,var(--primary)_70%,transparent)] transition-[transform,box-shadow] duration-200 hover:scale-[1.015] hover:shadow-[0_18px_40px_-14px_color-mix(in_oklab,var(--primary)_80%,transparent)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

export const GUEST_CTA_SECONDARY =
  "inline-flex w-full items-center justify-center gap-2 rounded-full border border-[color-mix(in_oklab,var(--foreground)_12%,transparent)] bg-card/80 px-6 py-3 text-sm font-semibold text-foreground backdrop-blur-sm transition-colors hover:border-foreground/25 hover:bg-card disabled:pointer-events-none disabled:opacity-50";

export const GUEST_CTA_GHOST =
  "inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground disabled:pointer-events-none disabled:opacity-50";

export const GUEST_INPUT =
  "h-12 w-full rounded-2xl border border-input bg-background/80 px-4 text-sm outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring/35";

export const GUEST_TEXTAREA =
  "min-h-28 w-full rounded-2xl border border-input bg-background/80 px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/35";

export const GUEST_PILL =
  "inline-flex h-9 shrink-0 items-center rounded-full border border-[color-mix(in_oklab,var(--foreground)_10%,transparent)] bg-card/50 px-4 text-[13px] font-semibold text-muted-foreground backdrop-blur-sm transition-all duration-200";

export const GUEST_PILL_ACTIVE =
  "border-transparent bg-primary text-primary-foreground shadow-[0_8px_20px_-10px_color-mix(in_oklab,var(--primary)_65%,transparent)]";

export const GUEST_ICON_BTN =
  "relative grid size-11 place-items-center rounded-full text-foreground/80 transition-all duration-150 hover:bg-foreground/[0.05] hover:text-foreground active:scale-95";

export const GUEST_SHEET_HANDLE =
  "mx-auto mt-2.5 mb-1 h-1 w-11 shrink-0 rounded-full bg-foreground/15";
