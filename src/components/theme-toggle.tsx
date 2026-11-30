"use client";

import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

/** Compact light/dark switch for guest header and dashboard. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolved, toggle } = useTheme();
  const dark = resolved === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "relative grid size-10 place-items-center rounded-full text-foreground/80 transition-all duration-150 hover:bg-foreground/[0.05] hover:text-foreground active:scale-95 sm:size-11",
        className,
      )}
      aria-label={dark ? "Passer en mode clair" : "Passer en mode sombre"}
      title={dark ? "Mode clair" : "Mode sombre"}
    >
      <Sun
        size={18}
        strokeWidth={1.75}
        className={cn("absolute transition-all duration-200", dark ? "scale-0 rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100")}
        aria-hidden
      />
      <Moon
        size={18}
        strokeWidth={1.75}
        className={cn("absolute transition-all duration-200", dark ? "scale-100 rotate-0 opacity-100" : "scale-0 -rotate-90 opacity-0")}
        aria-hidden
      />
    </button>
  );
}
