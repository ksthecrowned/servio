import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { MobileNav } from "@/components/dashboard/mobile-nav";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { signOutOwner } from "@/app/actions/auth";
import { ROLE_LABEL } from "@/lib/labels";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const restaurant = await requireCurrentRestaurant();
  const roleLabel = ROLE_LABEL[restaurant.role];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <MobileNav
        restaurantName={restaurant.restaurantName}
        roleLabel={roleLabel}
        signOut={signOutOwner}
      />

      <DashboardSidebar
        restaurantName={restaurant.restaurantName}
        roleLabel={roleLabel}
        signOut={signOutOwner}
      />

      <main className="min-h-screen md:pl-60">
        <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
