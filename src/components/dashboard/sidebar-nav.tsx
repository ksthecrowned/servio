"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  ClipboardList,
  Table2,
  UtensilsCrossed,
  Tag,
  Users,
  BarChart3,
  QrCode,
  Palette,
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
    label: "Catalogue",
    items: [
      { href: "/dashboard/menu", label: "Menu", icon: UtensilsCrossed, badgeKey: null },
      { href: "/dashboard/offers", label: "Offres", icon: Tag, badgeKey: null },
      { href: "/dashboard/qr", label: "QR codes", icon: QrCode, badgeKey: null },
    ],
  },
  {
    label: "Équipe",
    items: [{ href: "/dashboard/staff", label: "Personnel", icon: Users, badgeKey: null }],
  },
  {
    label: "Insights",
    items: [{ href: "/dashboard/analytics", label: "Statistiques", icon: BarChart3, badgeKey: null }],
  },
  {
    label: "Config",
    items: [
      { href: "/dashboard/branding", label: "Apparence", icon: Palette, badgeKey: null },
      { href: "/dashboard/settings", label: "Paramètres", icon: Settings, badgeKey: null },
    ],
  },
] as const;

export type NavBadges = {
  orders?: number;
  tables?: number;
};

export function SidebarNav({ badges }: { badges?: NavBadges }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <p className="px-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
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
                  "flex items-center gap-2.5 rounded-md border-l-2 px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "border-brand bg-accent text-accent-foreground"
                    : "border-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <Icon className="size-4" />
                <span className="flex-1">{label}</span>
                {typeof count === "number" && count > 0 ? (
                  <span className="rounded-full bg-brand/15 px-1.5 py-0.5 text-[10px] font-semibold text-brand">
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
