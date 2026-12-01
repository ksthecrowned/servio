import { BrandMark } from "@/components/brand-mark";
import { MobileNav } from "@/components/dashboard/mobile-nav";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { signOutOwner } from "@/app/actions/auth";
import { ROLE_LABEL } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const [{ count: openOrders }, { count: busyTables }] = await Promise.all([
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", restaurant.restaurantId)
      .in("status", ["awaiting_waiter", "pending", "accepted", "preparing", "ready"]),
    supabase
      .from("restaurant_tables")
      .select("id, branches!inner(restaurant_id)", { count: "exact", head: true })
      .eq("branches.restaurant_id", restaurant.restaurantId)
      .neq("status", "available"),
  ]);

  const badges = {
    orders: openOrders ?? 0,
    tables: busyTables ?? 0,
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground md:flex-row">
      <MobileNav
        restaurantName={restaurant.restaurantName}
        roleLabel={ROLE_LABEL[restaurant.role]}
        signOut={signOutOwner}
        badges={badges}
      />
      <aside className="hidden w-64 shrink-0 border-r border-border bg-background p-4 md:flex md:flex-col md:justify-between">
        <div>
          <BrandMark href="/dashboard" className="mb-6 px-3" />
          <SidebarNav badges={badges} />
        </div>
        <div className="border-t border-border pt-4">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="truncate px-2 text-sm font-medium">{restaurant.restaurantName}</p>
            <ThemeToggle />
          </div>
          <p className="px-3 text-xs text-muted-foreground">{ROLE_LABEL[restaurant.role]}</p>
          <form action={signOutOwner} className="mt-2 px-3">
            <Button type="submit" variant="ghost" size="sm" className="w-full justify-start px-0">
              Se déconnecter
            </Button>
          </form>
        </div>
      </aside>
      <main className="flex-1 p-4 sm:p-6">{children}</main>
    </div>
  );
}
