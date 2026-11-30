"use server";

import { revalidatePath } from "next/cache";

import { parseAllergenIds } from "@/lib/allergens";
import { formValues, type FormValues } from "@/lib/form-values";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { userFacingError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

const ITEM_FIELDS = [
  "categoryId",
  "name",
  "description",
  "ingredients",
  "basePrice",
  "isVeg",
  "isBestseller",
  "isAvailable",
] as const;

export type MenuActionState = {
  error: string | null;
  /** Bumped on each successful save so the form can reset client-only state. */
  savedAt?: number;
  /** What was typed, sent back on error so the form keeps it. */
  values?: FormValues<(typeof ITEM_FIELDS)[number]>;
};

async function syncMenuItemAllergens(
  supabase: Awaited<ReturnType<typeof createClient>>,
  itemId: string,
  allergenIds: number[],
) {
  const { error: clearError } = await supabase
    .from("menu_item_allergens")
    .delete()
    .eq("menu_item_id", itemId);
  if (clearError) return clearError;

  if (allergenIds.length === 0) return null;

  const { error: insertError } = await supabase.from("menu_item_allergens").insert(
    allergenIds.map((allergen_id) => ({ menu_item_id: itemId, allergen_id })),
  );
  return insertError;
}

export async function addMenuCategory(
  _prevState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const values = formValues(formData, ["name"]);
  if (!name) return { error: "Indiquez le nom de la catégorie.", values };

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { error } = await supabase
    .from("menu_categories")
    .insert({ restaurant_id: restaurant.restaurantId, name });

  if (error) return { error: userFacingError(error, "Une erreur est survenue. Réessayez."), values };

  revalidatePath("/dashboard/menu");
  return { error: null };
}

export async function addMenuItem(
  _prevState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const categoryId = String(formData.get("categoryId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const ingredients = String(formData.get("ingredients") ?? "").trim() || null;
  const basePrice = Number(formData.get("basePrice"));
  const isVeg = formData.get("isVeg") === "on";
  const isBestseller = formData.get("isBestseller") === "on";
  const imageUrl = String(formData.get("imageUrl") ?? "").trim() || null;
  const allergenIds = parseAllergenIds(formData);
  const values = formValues(formData, ITEM_FIELDS);

  if (!categoryId || !name || Number.isNaN(basePrice)) {
    return { error: "La catégorie, le nom et le prix sont obligatoires.", values };
  }

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { data: category } = await supabase
    .from("menu_categories")
    .select("id")
    .eq("id", categoryId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!category) return { error: "Catégorie introuvable.", values };

  const { data: created, error } = await supabase
    .from("menu_items")
    .insert({
      restaurant_id: restaurant.restaurantId,
      category_id: categoryId,
      name,
      description,
      ingredients,
      base_price: basePrice,
      is_veg: isVeg,
      is_bestseller: isBestseller,
      image_url: imageUrl,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { error: userFacingError(error, "Une erreur est survenue. Réessayez."), values };
  }

  const allergenError = await syncMenuItemAllergens(supabase, created.id, allergenIds);
  if (allergenError) {
    return {
      error: userFacingError(allergenError, "Plat créé, mais les allergènes n’ont pas pu être enregistrés."),
      values,
    };
  }

  revalidatePath("/dashboard/menu");
  return { error: null, savedAt: Date.now() };
}

export async function updateMenuItem(
  _prevState: MenuActionState,
  formData: FormData,
): Promise<MenuActionState> {
  const itemId = String(formData.get("itemId") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const ingredients = String(formData.get("ingredients") ?? "").trim() || null;
  const basePrice = Number(formData.get("basePrice"));
  const isVeg = formData.get("isVeg") === "on";
  const isBestseller = formData.get("isBestseller") === "on";
  const isAvailable = formData.get("isAvailable") === "on";
  const imageUrl = String(formData.get("imageUrl") ?? "").trim() || null;
  const allergenIds = parseAllergenIds(formData);
  const values = formValues(formData, ITEM_FIELDS);

  if (!itemId || !categoryId || !name || Number.isNaN(basePrice) || basePrice < 0) {
    return { error: "La catégorie, le nom et un prix valide sont obligatoires.", values };
  }

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { data: category } = await supabase
    .from("menu_categories")
    .select("id")
    .eq("id", categoryId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!category) return { error: "Catégorie introuvable.", values };

  const { error } = await supabase
    .from("menu_items")
    .update({
      category_id: categoryId,
      name,
      description,
      ingredients,
      base_price: basePrice,
      is_veg: isVeg,
      is_bestseller: isBestseller,
      is_available: isAvailable,
      image_url: imageUrl,
    })
    .eq("id", itemId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) return { error: userFacingError(error, "Une erreur est survenue. Réessayez."), values };

  const allergenError = await syncMenuItemAllergens(supabase, itemId, allergenIds);
  if (allergenError) {
    return {
      error: userFacingError(allergenError, "Plat enregistré, mais les allergènes n’ont pas pu être mis à jour."),
      values,
    };
  }

  revalidatePath("/dashboard/menu");
  return { error: null, savedAt: Date.now() };
}

export async function toggleMenuItemAvailability(itemId: string, isAvailable: boolean) {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();
  await supabase
    .from("menu_items")
    .update({ is_available: isAvailable })
    .eq("id", itemId)
    .eq("restaurant_id", restaurant.restaurantId);
  revalidatePath("/dashboard/menu");
}
