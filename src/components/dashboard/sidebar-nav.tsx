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
      { href: "/dashboard", label: "Vue d’ensemble", icon: LayoutDashboard },
      { href: "/dashboard/orders", label: "Commandes", icon: ClipboardList },
      { href: "/dashboard/reservations", label: "Réservations", icon: CalendarDays },
      { href: "/dashboard/tables", label: "Tables", icon: Table2 },
    ],
  },
  {
    label: "Catalogue",
    items: [
      { href: "/dashboard/menu", label: "Menu", icon: UtensilsCrossed },
      { href: "/dashboard/offers", label: "Offres", icon: Tag },
      { href: "/dashboard/qr", label: "QR codes", icon: QrCode },
    ],
  },
  {
    label: "Équipe",
    items: [{ href: "/dashboard/staff", label: "Personnel", icon: Users }],
  },
  {
    label: "Insights",
    items: [{ href: "/dashboard/analytics", label: "Statistiques", icon: BarChart3 }],
  },
  {
    label: "Config",
    items: [
      { href: "/dashboard/branding", label: "Apparence", icon: Palette },
      { href: "/dashboard/settings", label: "Paramètres", icon: Settings },
    ],
  },
] as const;

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-1">
          <p className="px-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {group.label}
          </p>
          {group.items.map(({ href, label, icon: Icon }) => {
            const isActive = href === "/dashboard" ? pathname === href : pathname.startsWith(href);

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
                {label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
