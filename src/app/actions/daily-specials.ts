"use server";

import { revalidatePath } from "next/cache";

import { formValues } from "@/lib/form-values";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { userFacingError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

const SPECIAL_FIELDS = ["name", "description", "price", "branchId"] as const;

export type DailySpecialState = {
  error: string | null;
  savedAt?: number;
  values?: { name?: string; description?: string; price?: string };
};

export async function addDailySpecial(
  _prevState: DailySpecialState,
  formData: FormData,
): Promise<DailySpecialState> {
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const price = Number(formData.get("price"));
  const branchId = String(formData.get("branchId") ?? "");
  const imageUrl = String(formData.get("imageUrl") ?? "").trim() || null;
  const values = formValues(formData, SPECIAL_FIELDS);

  if (!name || Number.isNaN(price) || !branchId) {
    return { error: "Le nom, le prix et la branche sont obligatoires.", values };
  }

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { data: branch } = await supabase
    .from("branches")
    .select("id")
    .eq("id", branchId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!branch) return { error: "Branche introuvable.", values };

  const { error } = await supabase.from("daily_specials").insert({
    restaurant_id: restaurant.restaurantId,
    branch_id: branchId,
    name,
    description,
    price,
    image_url: imageUrl,
  });

  if (error) return { error: userFacingError(error, "Une erreur est survenue. Réessayez."), values };

  revalidatePath("/dashboard/menu");
  return { error: null, savedAt: Date.now() };
}

export async function removeDailySpecial(id: string): Promise<void> {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  await supabase
    .from("daily_specials")
    .delete()
    .eq("id", id)
    .eq("restaurant_id", restaurant.restaurantId);

  revalidatePath("/dashboard/menu");
}
