"use server";

import { revalidatePath } from "next/cache";

import { formValues, type FormValues } from "@/lib/form-values";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { userFacingError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

const FIELDS = ["branchId", "label"] as const;

export type TableActionState = {
  error: string | null;
  savedAt?: number;
  /** What was typed, sent back on error so the form keeps it. */
  values?: FormValues<(typeof FIELDS)[number]>;
};

export async function addTable(
  _prevState: TableActionState,
  formData: FormData,
): Promise<TableActionState> {
  const branchId = String(formData.get("branchId") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  const values = formValues(formData, FIELDS);

  if (!branchId || !label) {
    return { error: "La succursale et le nom de la table sont obligatoires.", values };
  }

  await requireCurrentRestaurant();
  const supabase = await createClient();

  const { error } = await supabase.from("restaurant_tables").insert({ branch_id: branchId, label });

  if (error?.code === "23505") {
    return { error: `Une table « ${label} » existe déjà dans cette succursale.`, values };
  }
  if (error) {
    return { error: userFacingError(error, "Une erreur est survenue. Réessayez."), values };
  }

  revalidatePath("/dashboard/tables");
  return { error: null };
}

export async function renameTable(
  tableId: string,
  _prevState: TableActionState,
  formData: FormData,
): Promise<TableActionState> {
  const label = String(formData.get("label") ?? "").trim();
  const values = formValues(formData, ["label"]);
  if (!label) return { error: "Indiquez le nom de la table.", values };

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { data: table } = await supabase
    .from("restaurant_tables")
    .select("id, branch_id, branches!inner(restaurant_id)")
    .eq("id", tableId)
    .eq("branches.restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!table) return { error: "Table introuvable.", values };

  const { error } = await supabase
    .from("restaurant_tables")
    .update({ label })
    .eq("id", tableId);

  if (error?.code === "23505") {
    return { error: `Une table « ${label} » existe déjà dans cette succursale.`, values };
  }
  if (error) {
    return { error: userFacingError(error, "Impossible de renommer la table."), values };
  }

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/qr");
  return { error: null, savedAt: Date.now() };
}

export async function deleteTable(tableId: string): Promise<{ error: string | null }> {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { data: table } = await supabase
    .from("restaurant_tables")
    .select("id, branches!inner(restaurant_id)")
    .eq("id", tableId)
    .eq("branches.restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!table) return { error: "Table introuvable." };

  const { error } = await supabase.from("restaurant_tables").delete().eq("id", tableId);

  if (error) {
    if (error.code === "23503") {
      return {
        error:
          "Cette table a un historique (sessions ou réservations). Elle ne peut pas être supprimée.",
      };
    }
    return { error: userFacingError(error, "Impossible de supprimer la table.") };
  }

  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/qr");
  return { error: null };
}

/**
 * Assigns a table to a waiter (or clears it with null). The database checks
 * the waiter is active and works in the table's branch.
 */
export async function assignTableWaiter(
  tableId: string,
  staffId: string | null,
): Promise<TableActionState> {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { data: table } = await supabase
    .from("restaurant_tables")
    .select("id, branches!inner(restaurant_id)")
    .eq("id", tableId)
    .eq("branches.restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!table) return { error: "Table introuvable." };

  const { error } = await supabase
    .from("restaurant_tables")
    .update({ assigned_staff_id: staffId })
    .eq("id", tableId);

  if (error) return { error: userFacingError(error, "Une erreur est survenue. Réessayez.") };

  revalidatePath("/dashboard/tables");
  return { error: null };
}
