import { BrandMark } from "@/components/brand-mark";
import { AdminSidebarNav } from "@/components/admin/admin-sidebar-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { requirePlatformAdmin } from "@/lib/platform-admin";
import { signOutOwner } from "@/app/actions/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requirePlatformAdmin();

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-background p-4 md:flex md:flex-col md:justify-between">
        <div>
          <BrandMark href="/admin" label="Servio Admin" className="mb-6 px-3" />
          <AdminSidebarNav />
        </div>
        <div className="space-y-2 px-1">
          <div className="flex justify-end">
            <ThemeToggle />
          </div>
          <form action={signOutOwner} className="px-2">
            <Button type="submit" variant="ghost" size="sm" className="w-full justify-start px-0">
              Se déconnecter
            </Button>
          </form>
        </div>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
