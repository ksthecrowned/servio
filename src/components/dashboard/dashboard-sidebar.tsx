import { LogOut } from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { SidebarNav, type NavBadges } from "@/components/dashboard/sidebar-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function DashboardSidebar({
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
  const initial = restaurantName.trim().charAt(0).toUpperCase() || "R";

  return (
    <aside
      className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border/80 bg-dashboard-rail md:flex"
      aria-label="Navigation du tableau de bord"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 12% 0%, color-mix(in oklch, var(--brand) 22%, transparent), transparent 42%), linear-gradient(180deg, color-mix(in oklch, var(--foreground) 3%, transparent), transparent 28%)",
        }}
      />

      <div className="relative flex h-14 shrink-0 items-center border-b border-border/70 px-4">
        <BrandMark href="/dashboard" />
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav badges={badges} />
      </div>

      <div className="relative shrink-0 border-t border-border/70 p-3">
        <div className="flex items-center gap-2.5 rounded-lg bg-background/55 px-2.5 py-2 ring-1 ring-border/60">
          <span
            aria-hidden
            className="flex size-8 shrink-0 items-center justify-center rounded-md bg-brand text-xs font-semibold text-brand-foreground"
          >
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium leading-tight">{restaurantName}</p>
            <p className="truncate text-[11px] text-muted-foreground">{roleLabel}</p>
          </div>
          <ThemeToggle />
        </div>
        <form action={signOut} className="mt-2">
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="h-8 w-full justify-start gap-2 px-2.5 text-muted-foreground hover:text-foreground"
          >
            <LogOut className="size-3.5" />
            Se déconnecter
          </Button>
        </form>
      </div>
    </aside>
  );
}
