import { CalendarDays } from "lucide-react";

import { AddReservationForm } from "@/components/dashboard/add-reservation-form";
import { NoBranchCallout } from "@/components/dashboard/no-branch-callout";
import { ReservationStatusButton } from "@/components/dashboard/reservation-status-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";

const STATUS_LABEL: Record<string, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  seated: "Installée",
  cancelled: "Annulée",
  no_show: "Absent",
};

const STATUS_VARIANT: Record<string, "default" | "secondary" | "brand" | "destructive" | "outline"> = {
  pending: "outline",
  confirmed: "brand",
  seated: "default",
  cancelled: "secondary",
  no_show: "destructive",
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

type ReservationRow = {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  party_size: number;
  reserved_at: string;
  notes: string | null;
  status: string;
  branches: { name: string };
  tableLabel: string | null;
};

function groupByDate(reservations: ReservationRow[]) {
  const map = new Map<string, ReservationRow[]>();
  for (const r of reservations) {
    const key = r.reserved_at.slice(0, 10);
    const group = map.get(key) ?? [];
    group.push(r);
    map.set(key, group);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export default async function ReservationsPage() {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [{ data: rawReservations }, { data: branches }, { data: tables }] = await Promise.all([
    supabase
      .from("reservations")
      .select(
        "id, customer_name, customer_phone, party_size, reserved_at, notes, status, branches!inner(name), restaurant_tables(label)",
      )
      .eq("restaurant_id", restaurant.restaurantId)
      .gte("reserved_at", todayStart.toISOString())
      .order("reserved_at"),
    supabase
      .from("branches")
      .select("id, name")
      .eq("restaurant_id", restaurant.restaurantId)
      .order("name"),
    supabase
      .from("restaurant_tables")
      .select("id, label, branch_id, branches!inner(restaurant_id)")
      .eq("branches.restaurant_id", restaurant.restaurantId)
      .order("label"),
  ]);

  const reservations = (rawReservations ?? []).map((r) => ({
    id: r.id,
    customer_name: r.customer_name,
    customer_phone: r.customer_phone,
    party_size: r.party_size,
    reserved_at: r.reserved_at,
    notes: r.notes,
    status: r.status,
    branches: r.branches as { name: string },
    tableLabel: (r.restaurant_tables as { label: string } | null)?.label ?? null,
  }));

  const groups = groupByDate(reservations);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Réservations</h1>
        <p className="text-muted-foreground">
          Réservations à venir et du jour. Les serveurs peuvent les consulter dans leur app.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nouvelle réservation</CardTitle>
        </CardHeader>
        <CardContent>
          {branches && branches.length > 0 ? (
            <AddReservationForm
              branches={branches}
              tables={(tables ?? []).map((table) => ({
                id: table.id,
                label: table.label,
                branch_id: table.branch_id,
              }))}
            />
          ) : (
            <NoBranchCallout description="Créez une succursale avant d’enregistrer des réservations." />
          )}
        </CardContent>
      </Card>

      {groups.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-16 text-center text-muted-foreground">
          <CalendarDays className="size-10 opacity-30" />
          <p className="text-sm">Aucune réservation à venir.</p>
        </div>
      ) : (
        groups.map(([date, rows]) => (
          <section key={date} className="flex flex-col gap-3">
            <h2 className="font-semibold capitalize">{formatDate(date + "T00:00:00")}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((r) => (
                <Card key={r.id}>
                  <CardContent className="flex flex-col gap-2 pt-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium">{r.customer_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.branches.name} · {r.party_size} couvert{r.party_size > 1 ? "s" : ""}
                          {r.tableLabel
                            ? ` · ${/^table\b/i.test(r.tableLabel) ? r.tableLabel : `Table ${r.tableLabel}`}`
                            : ""}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <p className="text-sm font-semibold">{formatTime(r.reserved_at)}</p>
                        <Badge variant={STATUS_VARIANT[r.status] ?? "secondary"}>
                          {STATUS_LABEL[r.status] ?? r.status}
                        </Badge>
                      </div>
                    </div>
                    {r.customer_phone && (
                      <p className="text-xs text-muted-foreground">{r.customer_phone}</p>
                    )}
                    {r.notes && (
                      <p className="text-xs text-muted-foreground italic">{r.notes}</p>
                    )}
                    {r.status !== "seated" && r.status !== "cancelled" && r.status !== "no_show" && (
                      <ReservationStatusButton reservationId={r.id} />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
