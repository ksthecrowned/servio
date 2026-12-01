"use server";

import { revalidatePath } from "next/cache";

import { createAdminClient } from "@/lib/supabase/admin";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { requireStaffSession } from "@/lib/staff-session";

export type ReservationFormState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "success" };

export async function createReservation(
  _prev: ReservationFormState,
  formData: FormData,
): Promise<ReservationFormState> {
  const restaurant = await requireCurrentRestaurant();
  const admin = createAdminClient();

  const customerName = String(formData.get("customer_name") ?? "").trim();
  const customerPhone = String(formData.get("customer_phone") ?? "").trim() || null;
  const partySizeRaw = Number(formData.get("party_size"));
  const partySize = Number.isInteger(partySizeRaw) && partySizeRaw >= 1 ? partySizeRaw : 0;
  const reservedAt = String(formData.get("reserved_at") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 500) || null;
  const branchId = String(formData.get("branch_id") ?? "").trim();
  const tableIdRaw = String(formData.get("table_id") ?? "").trim();
  const tableId = tableIdRaw || null;

  if (!customerName) return { status: "error", message: "Le nom du client est requis." };
  if (partySize < 1) return { status: "error", message: "Le nombre de couverts doit être ≥ 1." };
  if (!reservedAt) return { status: "error", message: "La date et l'heure sont requises." };
  if (!branchId) return { status: "error", message: "Succursale manquante." };

  const { data: branch } = await admin
    .from("branches")
    .select("id")
    .eq("id", branchId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();
  if (!branch) return { status: "error", message: "Succursale introuvable." };

  if (tableId) {
    const { data: table } = await admin
      .from("restaurant_tables")
      .select("id")
      .eq("id", tableId)
      .eq("branch_id", branchId)
      .maybeSingle();
    if (!table) return { status: "error", message: "Table introuvable pour cette succursale." };
  }

  const { error } = await admin.from("reservations").insert({
    restaurant_id: restaurant.restaurantId,
    branch_id: branchId,
    table_id: tableId,
    customer_name: customerName,
    customer_phone: customerPhone,
    party_size: partySize,
    reserved_at: reservedAt,
    notes,
    status: "confirmed",
  });

  if (error) return { status: "error", message: "Impossible de créer la réservation." };

  revalidatePath("/dashboard/reservations");
  return { status: "success" };
}

export async function updateReservation(
  reservationId: string,
  _prev: ReservationFormState,
  formData: FormData,
): Promise<ReservationFormState> {
  const restaurant = await requireCurrentRestaurant();
  const admin = createAdminClient();

  const customerName = String(formData.get("customer_name") ?? "").trim();
  const customerPhone = String(formData.get("customer_phone") ?? "").trim() || null;
  const partySizeRaw = Number(formData.get("party_size"));
  const partySize = Number.isInteger(partySizeRaw) && partySizeRaw >= 1 ? partySizeRaw : 0;
  const reservedAt = String(formData.get("reserved_at") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 500) || null;
  const branchId = String(formData.get("branch_id") ?? "").trim();
  const tableIdRaw = String(formData.get("table_id") ?? "").trim();
  const tableId = tableIdRaw || null;

  if (!customerName) return { status: "error", message: "Le nom du client est requis." };
  if (partySize < 1) return { status: "error", message: "Le nombre de couverts doit être ≥ 1." };
  if (!reservedAt) return { status: "error", message: "La date et l'heure sont requises." };
  if (!branchId) return { status: "error", message: "Succursale manquante." };

  const { data: existing } = await admin
    .from("reservations")
    .select("id, status")
    .eq("id", reservationId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!existing) return { status: "error", message: "Réservation introuvable." };
  if (existing.status === "seated" || existing.status === "cancelled" || existing.status === "no_show") {
    return { status: "error", message: "Cette réservation ne peut plus être modifiée." };
  }

  const { data: branch } = await admin
    .from("branches")
    .select("id")
    .eq("id", branchId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();
  if (!branch) return { status: "error", message: "Succursale introuvable." };

  if (tableId) {
    const { data: table } = await admin
      .from("restaurant_tables")
      .select("id")
      .eq("id", tableId)
      .eq("branch_id", branchId)
      .maybeSingle();
    if (!table) return { status: "error", message: "Table introuvable pour cette succursale." };
  }

  const { error } = await admin
    .from("reservations")
    .update({
      branch_id: branchId,
      table_id: tableId,
      customer_name: customerName,
      customer_phone: customerPhone,
      party_size: partySize,
      reserved_at: reservedAt,
      notes,
    })
    .eq("id", reservationId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) return { status: "error", message: "Impossible de modifier la réservation." };

  revalidatePath("/dashboard/reservations");
  return { status: "success" };
}

export async function updateReservationStatus(
  id: string,
  status: "confirmed" | "seated" | "cancelled" | "no_show",
): Promise<{ error: string | null }> {
  const restaurant = await requireCurrentRestaurant();
  const admin = createAdminClient();

  const { error } = await admin
    .from("reservations")
    .update({ status })
    .eq("id", id)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) return { error: "Impossible de mettre à jour la réservation." };

  revalidatePath("/dashboard/reservations");
  return { error: null };
}

/** Pour l'app serveur : marquer arrivée ou no-show. */
export async function updateReservationStatusStaff(
  id: string,
  status: "seated" | "no_show",
): Promise<{ error: string | null }> {
  const session = await requireStaffSession("waiter");
  const admin = createAdminClient();

  const { data: reservation } = await admin
    .from("reservations")
    .select("id, branch_id")
    .eq("id", id)
    .maybeSingle();

  if (!reservation) return { error: "Réservation introuvable." };

  const scope = session.branchId ? [session.branchId] : (await admin
    .from("branches")
    .select("id")
    .eq("restaurant_id", session.restaurantId)
    .then(({ data }) => (data ?? []).map((b) => b.id)));

  if (!scope.includes(reservation.branch_id)) return { error: "Accès refusé." };

  const { error } = await admin
    .from("reservations")
    .update({ status })
    .eq("id", id);

  if (error) return { error: "Impossible de mettre à jour la réservation." };

  return { error: null };
}
