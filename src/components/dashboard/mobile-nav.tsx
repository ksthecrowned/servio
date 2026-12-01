"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

import { BrandMark } from "@/components/brand-mark";
import { SidebarNav, type NavBadges } from "@/components/dashboard/sidebar-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function MobileNav({
  restaurantName,
  roleLabel,
  signOut,
  badges,
}: {
  restaurantName: string;
  roleLabel: string;
  signOut: () => Promise<void>;
  badges?: NavBadges;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur md:hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <BrandMark href="/dashboard" />
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </Button>
      </div>

      {open ? (
        <div className="fixed inset-0 top-14.25 z-40 flex">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Fermer"
            onClick={() => setOpen(false)}
          />
          <div className="relative z-10 flex h-full w-[min(100%,18rem)] flex-col border-r border-border bg-background p-3 shadow-lg">
            <div className="mb-3 px-2">
              <p className="truncate text-sm font-medium">{restaurantName}</p>
              <p className="text-xs text-muted-foreground">{roleLabel}</p>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <SidebarNav badges={badges} />
            </div>
            <div className="mt-3 flex items-center justify-between border-t pt-3">
              <ThemeToggle />
              <form action={signOut}>
                <Button type="submit" variant="ghost" size="sm">
                  Se déconnecter
                </Button>
              </form>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
