"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  Table2,
  UtensilsCrossed,
  Users,
  BarChart3,
  QrCode,
  Settings,
} from "lucide-react";

import { cn } from "@/lib/utils";

const NAV_GROUPS = [
  {
    label: "Service",
    items: [
      { href: "/dashboard", label: "Vue d’ensemble", icon: LayoutDashboard, badgeKey: null },
      { href: "/dashboard/orders", label: "Commandes", icon: ClipboardList, badgeKey: "orders" as const },
      { href: "/dashboard/reservations", label: "Réservations", icon: CalendarDays, badgeKey: null },
      { href: "/dashboard/tables", label: "Tables", icon: Table2, badgeKey: "tables" as const },
    ],
  },
  {
    label: "Ops",
    items: [
      { href: "/dashboard/menu", label: "Menu", icon: UtensilsCrossed, badgeKey: null },
      { href: "/dashboard/qr", label: "QR codes", icon: QrCode, badgeKey: null },
      { href: "/dashboard/staff", label: "Personnel", icon: Users, badgeKey: null },
      { href: "/dashboard/analytics", label: "Statistiques", icon: BarChart3, badgeKey: null },
    ],
  },
  {
    label: "Config",
    items: [{ href: "/dashboard/settings", label: "Paramètres", icon: Settings, badgeKey: null }],
  },
] as const;

export type NavBadges = {
  orders?: number;
  tables?: number;
};

export function SidebarNav({ badges }: { badges?: NavBadges }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-0.5">
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/80">
            {group.label}
          </p>
          {group.items.map(({ href, label, icon: Icon, badgeKey }) => {
            const isActive = href === "/dashboard" ? pathname === href : pathname.startsWith(href);
            const count = badgeKey && badges ? badges[badgeKey] : undefined;

            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-[background-color,color,box-shadow] duration-150",
                  isActive
                    ? "bg-background text-foreground shadow-sm ring-1 ring-border/70"
                    : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-1.5 left-0 w-0.5 rounded-full transition-opacity",
                    isActive ? "bg-brand opacity-100" : "opacity-0",
                  )}
                />
                <Icon
                  className={cn(
                    "size-4 shrink-0 transition-colors",
                    isActive ? "text-brand" : "text-muted-foreground group-hover:text-foreground",
                  )}
                />
                <span className="flex-1 truncate">{label}</span>
                {typeof count === "number" && count > 0 ? (
                  <span className="min-w-5 rounded-md bg-brand/15 px-1.5 py-0.5 text-center text-[10px] font-semibold tabular-nums text-brand">
                    {count > 99 ? "99+" : count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
