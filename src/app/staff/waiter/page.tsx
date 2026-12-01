import { staffLogout } from "@/app/actions/staff-auth";
import { AutoRefresh } from "@/components/auto-refresh";
import { BriefingBanner } from "@/components/staff/briefing-banner";
import { StaffAlerts } from "@/components/staff/staff-alerts";
import { WaiterBoard } from "@/components/staff/waiter-board";
import { Button } from "@/components/ui/button";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffSession } from "@/lib/staff-session";
import { planWaiterFloor } from "@/lib/waiter-floor";

const NO_BRANCH = ["00000000-0000-0000-0000-000000000000"];

export default async function WaiterPage() {
  const session = await requireStaffSession("waiter");
  const admin = createAdminClient();

  const { data: branches } = await admin
    .from("branches")
    .select("id")
    .eq("restaurant_id", session.restaurantId);

  const branchIds = session.branchId
    ? [session.branchId]
    : (branches ?? []).map((branch) => branch.id);
  const scope = branchIds.length > 0 ? branchIds : NO_BRANCH;

  const briefings24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const [
    { data: tables },
    { data: requests },
    { data: readyOrders },
    { data: awaitingOrders },
    { data: waiters },
    { data: rawSessions },
    { data: rawBriefings },
    { data: rawReservations },
  ] = await Promise.all([
    admin.from("restaurant_tables").select("id, label, status, assigned_staff_id, branch_id").in("branch_id", scope),
    admin
      .from("waiter_requests")
      .select("id, type, note, created_at, acknowledged_at, assigned_staff_id, table_id")
      .in("branch_id", scope)
      .is("resolved_at", null)
      .order("created_at"),
    admin
      .from("orders")
      .select(
        "id, order_number, table_sessions!orders_table_session_id_fkey(table_id), order_items(id, item_name, variant_name, quantity)",
      )
      .eq("restaurant_id", session.restaurantId)
      .in("branch_id", scope)
      .eq("status", "ready")
      .order("updated_at"),
    admin
      .from("orders")
      .select(
        `id, order_number, total_amount,
         table_sessions!orders_table_session_id_fkey(table_id, restaurant_tables!table_sessions_table_id_fkey(label, assigned_staff_id)),
         order_items(id, item_name, variant_name, quantity, unit_price, special_instructions, addon_selection)`,
      )
      .eq("restaurant_id", session.restaurantId)
      .in("branch_id", scope)
      .eq("status", "awaiting_waiter")
      .order("created_at"),
    admin
      .from("staff")
      .select("id, name")
      .eq("restaurant_id", session.restaurantId)
      .eq("role", "waiter")
      .eq("is_active", true)
      .order("name"),
    admin
      .from("table_sessions")
      .select("id, table_id, scanned_at, orders!orders_table_session_id_fkey(id)")
      .in("branch_id", scope)
      .neq("status", "closed")
      .not("scanned_at", "is", null)
      .is("greeted_at", null),
    admin
      .from("service_briefings")
      .select("id, content, sent_at, profiles(full_name)")
      .eq("restaurant_id", session.restaurantId)
      .in("branch_id", scope)
      .gte("sent_at", briefings24h)
      .order("sent_at", { ascending: false })
      .limit(10),
    admin
      .from("reservations")
      .select("id, customer_name, customer_phone, party_size, reserved_at, notes, status")
      .in("branch_id", scope)
      .gte("reserved_at", todayStart.toISOString())
      .lt("reserved_at", todayEnd.toISOString())
      .not("status", "in", '("cancelled","no_show")')
      .order("reserved_at"),
  ]);

  const briefings = (rawBriefings ?? []).map((b) => ({
    id: b.id,
    content: b.content,
    sent_at: b.sent_at ?? "",
    sent_by_name: (b.profiles as { full_name: string | null } | null)?.full_name ?? null,
  }));

  const activeSessions = (rawSessions ?? [])
    .filter((s) => s.scanned_at)
    .map((s) => ({
      id: s.id,
      table_id: s.table_id,
      scanned_at: s.scanned_at as string,
      order_count: Array.isArray(s.orders) ? s.orders.length : 0,
    }));

  const floor = planWaiterFloor({
    staffId: session.staffId,
    tables: tables ?? [],
    requests: requests ?? [],
    readyOrders: (readyOrders ?? []).map((order) => ({
      id: order.id,
      order_number: order.order_number,
      table_id: order.table_sessions?.table_id ?? null,
      items: order.order_items,
    })),
    waiterNames: new Map((waiters ?? []).map((waiter) => [waiter.id, waiter.name])),
    activeSessions,
  });

  const reservations = (rawReservations ?? []).map((r) => ({
    id: r.id,
    customer_name: r.customer_name,
    customer_phone: r.customer_phone,
    party_size: r.party_size,
    reserved_at: r.reserved_at,
    notes: r.notes,
    status: r.status,
  }));

  const awaiting = (awaitingOrders ?? []).map((order) => {
    const sessionRow = order.table_sessions as unknown as {
      table_id: string | null;
      restaurant_tables: { label: string; assigned_staff_id: string | null } | null;
    } | null;
    const table = sessionRow?.restaurant_tables;
    const mine =
      !table?.assigned_staff_id || table.assigned_staff_id === session.staffId;
    return {
      id: order.id,
      order_number: order.order_number,
      total_amount: order.total_amount,
      tableLabel: table?.label ?? null,
      mine,
      note:
        table?.assigned_staff_id && table.assigned_staff_id !== session.staffId
          ? "Table d’un collègue"
          : null,
      order_items: order.order_items.map((item) => ({
        id: item.id,
        item_name: item.item_name,
        variant_name: item.variant_name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        special_instructions: item.special_instructions,
        addon_selection: (item.addon_selection ?? []) as { name?: string; price?: number }[],
      })),
    };
  });

  const awaitingAlerts = awaiting
    .filter((order) => order.mine)
    .map((order) => ({
      key: `awaiting:${order.id}`,
      kind: "new_order" as const,
      title: `Commande à confirmer — ${
        order.tableLabel
          ? /^table\b/i.test(order.tableLabel)
            ? order.tableLabel
            : `Table ${order.tableLabel}`
          : `n° ${order.order_number}`
      }`,
      body: order.order_items.map((item) => `${item.item_name} × ${item.quantity}`).join(", "),
    }));

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 bg-muted/20 p-4 sm:p-6">
      <AutoRefresh intervalMs={4000} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Service</h1>
          <p className="text-muted-foreground">{session.name}</p>
        </div>
        <form action={staffLogout}>
          <Button type="submit" variant="outline">
            Quitter
          </Button>
        </form>
      </div>
      <BriefingBanner briefings={briefings} />
      <StaffAlerts
        staffId={session.staffId}
        alerts={[...awaitingAlerts, ...floor.alerts]}
        screenName="Service"
      />
      <WaiterBoard
        staffId={session.staffId}
        floor={floor}
        colleagues={(waiters ?? []).filter((waiter) => waiter.id !== session.staffId)}
        reservations={reservations}
        awaitingOrders={awaiting}
      />
    </div>
  );
}
