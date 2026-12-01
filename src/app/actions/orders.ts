"use server";

import { clientIp } from "@/lib/client-ip";
import { createAdminClient } from "@/lib/supabase/admin";
import { userFacingError } from "@/lib/supabase/errors";
import type { Enums } from "@/lib/supabase/types";

export type PlaceOrderLine = {
  itemId: string;
  variantId: string | null;
  addonIds: string[];
  quantity: number;
  specialInstructions: string;
};

export type PlaceOrderInput = {
  restaurantSlug: string;
  branchSlug: string;
  tableId?: string;
  lines: PlaceOrderLine[];
  couponCode?: string;
  customerName?: string;
  customerPhone?: string;
};

export type PlaceOrderResult = { orderId: string; orderNumber: number } | { error: string };

/**
 * Places a customer order. The client cart only drives the UI: prices,
 * coupon and totals are all resolved inside the `place_order` database
 * function, in one transaction, so a tampered request cannot change what
 * the restaurant gets paid and a failure leaves nothing half-written.
 */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  if (!input.lines || input.lines.length === 0) {
    return { error: "Votre panier est vide." };
  }
  // Orders come from a table's QR: that's what ties them to a session, a
  // waiter and the rate limit below.
  if (!input.tableId) {
    return { error: "Scannez le QR code de votre table pour commander." };
  }

  const admin = createAdminClient();

  // Rate limit (per table and per device), recorded before the order so a
  // burst of parallel requests is counted; given back if the order fails.
  const { data: attemptId, error: limitError } = await admin.rpc("begin_guest_action", {
    p_table_id: input.tableId,
    p_ip: await clientIp(),
    p_action: "order",
  });
  if (limitError || !attemptId) {
    return { error: userFacingError(limitError, "Impossible d’envoyer la commande. Réessayez.") };
  }

  const { data, error } = await admin
    .rpc("place_order", {
      p_restaurant_slug: input.restaurantSlug,
      p_branch_slug: input.branchSlug,
      p_lines: input.lines.map((line) => ({
        item_id: line.itemId,
        variant_id: line.variantId,
        addon_ids: line.addonIds,
        quantity: line.quantity,
        special_instructions: line.specialInstructions,
      })),
      p_table_id: input.tableId,
      p_coupon_code: input.couponCode,
      p_customer_name: input.customerName,
      p_customer_phone: input.customerPhone,
    })
    .single();

  if (error || !data) {
    await admin.rpc("cancel_guest_action", { p_id: attemptId });
    return { error: userFacingError(error, "Impossible d’envoyer la commande. Réessayez.") };
  }

  return { orderId: data.order_id, orderNumber: data.order_number };
}

export type TableOrder = {
  id: string;
  order_number: number;
  status: Enums<"order_status">;
  total_amount: number;
  created_at: string;
};

/**
 * Orders of the table's current session, so guests can get back to their
 * order tracking from the table menu. Scoped to the active session: guests
 * at the next sitting don't see the previous table's orders.
 */
export async function listTableOrders(branchId: string, tableId: string): Promise<TableOrder[]> {
  const admin = createAdminClient();

  const { data: session } = await admin
    .from("table_sessions")
    .select("id")
    .eq("table_id", tableId)
    .eq("branch_id", branchId)
    .neq("status", "closed")
    .maybeSingle();

  if (!session) return [];

  const { data } = await admin
    .from("orders")
    .select("id, order_number, status, total_amount, created_at")
    .eq("table_session_id", session.id)
    .order("created_at", { ascending: false });

  return data ?? [];
}

export type StaffOrderLine = { itemId: string; variantId: string | null; quantity: number };

export type MenuCategory = {
  id: string;
  name: string;
  items: { id: string; name: string; base_price: number; variants: { id: string; name: string; price: number }[] }[];
};

/** Loads the menu for a waiter's restaurant so they can build a staff order. */
export async function getMenuForStaffOrder(): Promise<MenuCategory[]> {
  const admin = createAdminClient();
  const { requireStaffSession } = await import("@/lib/staff-session");
  const session = await requireStaffSession("waiter");

  const { data } = await admin
    .from("menu_categories")
    .select(
      "id, name, menu_items!inner(id, name, base_price, is_available, menu_variants(id, name, price))",
    )
    .eq("restaurant_id", session.restaurantId)
    .eq("menu_items.is_available", true)
    .order("sort_order");

  return (data ?? []).map((cat) => ({
    id: cat.id,
    name: cat.name,
    items: (cat.menu_items as unknown as {
      id: string; name: string; base_price: number;
      menu_variants: { id: string; name: string; price: number }[];
    }[]).map((item) => ({
      id: item.id,
      name: item.name,
      base_price: item.base_price,
      variants: item.menu_variants ?? [],
    })),
  }));
}

export type PlaceStaffOrderResult = { orderId: string; orderNumber: number } | { error: string };

/** Places an order on behalf of a table (waiter-side). Prices are resolved from DB. */
export async function placeStaffOrder(
  tableId: string,
  lines: StaffOrderLine[],
): Promise<PlaceStaffOrderResult> {
  if (!lines.length) return { error: "La commande est vide." };

  const admin = createAdminClient();
  const { requireStaffSession } = await import("@/lib/staff-session");
  const session = await requireStaffSession("waiter");

  const { data: tableSession } = await admin
    .from("table_sessions")
    .select("id, branch_id")
    .eq("table_id", tableId)
    .neq("status", "closed")
    .order("opened_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!tableSession) return { error: "Aucune session ouverte sur cette table." };

  const itemIds = lines.map((l) => l.itemId);

  const { data: items } = await admin
    .from("menu_items")
    .select("id, name, base_price")
    .in("id", itemIds)
    .eq("restaurant_id", session.restaurantId);

  if (!items || items.length === 0) return { error: "Articles introuvables." };

  const variantIds = lines.map((l) => l.variantId).filter(Boolean) as string[];
  const { data: variants } = variantIds.length
    ? await admin.from("menu_variants").select("id, name, price").in("id", variantIds)
    : { data: [] };

  const variantMap = new Map((variants ?? []).map((v) => [v.id, v]));
  const itemMap = new Map(items.map((i) => [i.id, i]));

  let subtotal = 0;
  const orderLines = lines.map((line) => {
    const item = itemMap.get(line.itemId);
    if (!item) throw new Error(`Item ${line.itemId} introuvable`);
    const variant = line.variantId ? variantMap.get(line.variantId) : null;
    // Variant price is the full unit price, not a delta.
    const unitPrice = variant ? variant.price : item.base_price;
    subtotal += unitPrice * line.quantity;
    return { item, variant, unitPrice, quantity: line.quantity };
  });

  const { data: order, error: orderError } = await admin
    .from("orders")
    .insert({
      restaurant_id: session.restaurantId,
      branch_id: tableSession.branch_id,
      table_session_id: tableSession.id,
      status: "pending",
      subtotal,
      discount_amount: 0,
      tax_amount: 0,
      service_charge_amount: 0,
      total_amount: subtotal,
      placed_by_staff_id: session.staffId,
    })
    .select("id, order_number")
    .single();

  if (orderError || !order) return { error: "Impossible de créer la commande." };

  const { error: itemsError } = await admin.from("order_items").insert(
    orderLines.map((line) => ({
      order_id: order.id,
      item_id: line.item.id,
      item_name: line.item.name,
      variant_id: line.variant?.id ?? null,
      variant_name: line.variant?.name ?? null,
      unit_price: line.unitPrice,
      quantity: line.quantity,
      addon_selection: [],
    })),
  );

  if (itemsError) {
    await admin.from("orders").delete().eq("id", order.id);
    return { error: "Impossible d'enregistrer les articles." };
  }

  await admin.from("order_status_history").insert({
    order_id: order.id,
    status: "pending",
    changed_by_staff_id: session.staffId,
  });

  return { orderId: order.id, orderNumber: order.order_number };
}

/** Returns true once the session is closed (bill paid and session ended). */
export async function checkSessionPaid(sessionId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("table_sessions")
    .select("status")
    .eq("id", sessionId)
    .maybeSingle();
  return data?.status === "closed";
}
