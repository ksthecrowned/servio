import { AutoRefresh } from "@/components/auto-refresh";
import { AddTableForm } from "@/components/dashboard/add-table-form";
import { NoBranchCallout } from "@/components/dashboard/no-branch-callout";
import { TableActions } from "@/components/dashboard/table-actions";
import { TableWaiterSelect } from "@/components/dashboard/table-waiter-select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TABLE_STATUS_LABEL } from "@/lib/labels";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

const STATUS_VARIANT: Record<string, "default" | "brand" | "secondary" | "destructive" | "outline"> = {
  available: "secondary",
  occupied: "default",
  order_pending: "brand",
  preparing: "default",
  ready: "default",
  bill_requested: "destructive",
  cleaning: "outline",
};

export default async function TablesPage() {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { data: branches } = await supabase
    .from("branches")
    .select("id, name")
    .eq("restaurant_id", restaurant.restaurantId)
    .order("name");

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const tomorrow = new Date(todayStart);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [{ data: tables }, { data: waiters }, { data: reservations }] = await Promise.all([
    supabase
      .from("restaurant_tables")
      .select("id, label, status, assigned_staff_id, branch_id, branches!inner(id, name, restaurant_id)")
      .eq("branches.restaurant_id", restaurant.restaurantId)
      .order("label"),
    supabase
      .from("staff")
      .select("id, name, branch_id")
      .eq("restaurant_id", restaurant.restaurantId)
      .eq("role", "waiter")
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("reservations")
      .select("id, table_id, customer_name, reserved_at, party_size")
      .eq("restaurant_id", restaurant.restaurantId)
      .not("table_id", "is", null)
      .in("status", ["pending", "confirmed"])
      .gte("reserved_at", todayStart.toISOString())
      .lt("reserved_at", tomorrow.toISOString()),
  ]);

  const reservationByTable = new Map(
    (reservations ?? [])
      .filter((r): r is typeof r & { table_id: string } => Boolean(r.table_id))
      .map((r) => [r.table_id, r]),
  );

  return (
    <div className="flex flex-col gap-6">
      <AutoRefresh intervalMs={8000} />
      <div>
        <h1 className="text-2xl font-semibold">Tables</h1>
        <p className="text-muted-foreground">
          Gérez les tables de vos succursales et leur serveur attitré : il reçoit en priorité les
          demandes et les commandes prêtes de ses tables. Une table sans serveur attitré alerte toute
          l’équipe de salle.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ajouter une table</CardTitle>
        </CardHeader>
        <CardContent>
          {branches && branches.length > 0 ? (
            <AddTableForm branches={branches} />
          ) : (
            <NoBranchCallout description="Créez une succursale avant d’ajouter des tables." />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(tables ?? []).map((table) => (
          <Card
            key={table.id}
            className={cn(!table.assigned_staff_id && "border-amber-500/40")}
          >
            <CardContent className="flex flex-col gap-3 pt-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{table.label}</p>
                  <p className="text-xs text-muted-foreground">{table.branches.name}</p>
                </div>
                <Badge variant={STATUS_VARIANT[table.status] ?? "secondary"}>
                  {TABLE_STATUS_LABEL[table.status]}
                </Badge>
              </div>
              {reservationByTable.get(table.id) ? (
                <p className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-900 dark:text-amber-200">
                  Réservée — {reservationByTable.get(table.id)!.customer_name},{" "}
                  {reservationByTable.get(table.id)!.party_size} pers.,{" "}
                  {new Date(reservationByTable.get(table.id)!.reserved_at).toLocaleTimeString("fr-FR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              ) : null}
              <TableWaiterSelect
                tableId={table.id}
                tableLabel={table.label}
                assignedStaffId={table.assigned_staff_id}
                waiters={(waiters ?? []).filter(
                  (waiter) => waiter.branch_id === null || waiter.branch_id === table.branch_id,
                )}
              />
              <TableActions tableId={table.id} label={table.label} />
            </CardContent>
          </Card>
        ))}
        {(!tables || tables.length === 0) && (
          <p className="text-sm text-muted-foreground">Aucune table pour l’instant.</p>
        )}
      </div>
    </div>
  );
}
