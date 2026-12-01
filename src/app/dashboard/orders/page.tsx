import Link from "next/link";

import { AutoRefresh } from "@/components/auto-refresh";
import { CancelOrderControl } from "@/components/orders/cancel-order-control";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/currency";
import { ORDER_STATUS_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { Enums } from "@/lib/supabase/types";

const FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "Toutes" },
  { value: "open", label: "En cours" },
  { value: "awaiting_waiter", label: "À confirmer" },
  { value: "pending", label: "En cuisine" },
  { value: "preparing", label: "Préparation" },
  { value: "ready", label: "Prêtes" },
  { value: "completed", label: "Terminées" },
  { value: "cancelled", label: "Annulées" },
];

const OPEN_STATUSES = [
  "awaiting_waiter",
  "pending",
  "accepted",
  "preparing",
  "ready",
] as const;

function formatTime(iso: string) {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ordersHref(status: string, q: string) {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (q) params.set("q", q);
  const qs = params.toString();
  return qs ? `/dashboard/orders?${qs}` : "/dashboard/orders";
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const { status: statusFilter = "all", q: rawQuery = "" } = await searchParams;
  const queryText = rawQuery.trim().toLowerCase();
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  let query = supabase
    .from("orders")
    .select(
      `id, order_number, status, total_amount, created_at, cancel_reason,
       branches!orders_branch_id_fkey(name),
       table_sessions!orders_table_session_id_fkey(restaurant_tables!table_sessions_table_id_fkey(label)),
       order_items(id, item_name, variant_name, quantity, unit_price, special_instructions)`,
    )
    .eq("restaurant_id", restaurant.restaurantId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (statusFilter === "open") {
    query = query.in("status", [...OPEN_STATUSES]);
  } else if (statusFilter !== "all" && statusFilter in ORDER_STATUS_LABEL) {
    query = query.eq("status", statusFilter as Enums<"order_status">);
  }

  const { data: orders } = await query;

  const displayOrders = (orders ?? []).filter((order) => {
    if (!queryText) return true;
    const tableLabel = order.table_sessions?.restaurant_tables?.label ?? "";
    return `${order.order_number} ${tableLabel}`.toLowerCase().includes(queryText);
  });

  return (
    <div className="flex flex-col gap-6">
      <AutoRefresh intervalMs={5000} />
      <div>
        <h1 className="text-2xl font-semibold">Commandes</h1>
        <p className="text-muted-foreground">
          Commandes en cours et récentes, avec détail des plats et table.
        </p>
      </div>

      <form className="max-w-sm" action="/dashboard/orders" method="get">
        {statusFilter !== "all" ? (
          <input type="hidden" name="status" value={statusFilter} />
        ) : null}
        <Input
          name="q"
          defaultValue={rawQuery.trim()}
          placeholder="Rechercher n° ou table…"
          aria-label="Rechercher une commande"
        />
      </form>

      <div role="tablist" aria-label="Filtrer les commandes" className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => {
          const active = statusFilter === filter.value;
          return (
            <Link
              key={filter.value}
              role="tab"
              aria-selected={active}
              href={ordersHref(filter.value, rawQuery.trim())}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
              )}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Commandes récentes</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {displayOrders.map((order) => {
            const tableLabel = order.table_sessions?.restaurant_tables?.label ?? null;
            return (
              <div key={order.id} className="flex flex-col gap-2 border-b py-3 last:border-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">Commande n° {order.order_number}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatTime(order.created_at)}
                      {order.branches?.name ? ` · ${order.branches.name}` : ""}
                      {tableLabel
                        ? ` · ${/^table\b/i.test(tableLabel) ? tableLabel : `Table ${tableLabel}`}`
                        : ""}
                      {order.status === "cancelled" && order.cancel_reason
                        ? ` · ${order.cancel_reason}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        order.status === "cancelled"
                          ? "font-medium text-muted-foreground line-through"
                          : "font-medium"
                      }
                    >
                      {formatCurrency(order.total_amount)}
                    </span>
                    <Badge variant={order.status === "cancelled" ? "outline" : "default"}>
                      {ORDER_STATUS_LABEL[order.status]}
                    </Badge>
                  </div>
                </div>

                {order.order_items.length > 0 ? (
                  <ul className="space-y-1 rounded-md bg-muted/40 px-3 py-2 text-sm">
                    {order.order_items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-3">
                        <span>
                          {item.quantity}× {item.item_name}
                          {item.variant_name ? ` · ${item.variant_name}` : ""}
                          {item.special_instructions ? (
                            <span className="text-muted-foreground"> — {item.special_instructions}</span>
                          ) : null}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {formatCurrency(item.unit_price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {OPEN_STATUSES.includes(order.status as (typeof OPEN_STATUSES)[number]) ? (
                  <div className="self-end">
                    <CancelOrderControl orderId={order.id} as="owner" />
                  </div>
                ) : null}
              </div>
            );
          })}
          {displayOrders.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {queryText
                ? "Aucune commande ne correspond à cette recherche."
                : "Aucune commande pour ce filtre. Les commandes passées depuis le menu QR apparaîtront ici en temps réel."}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
