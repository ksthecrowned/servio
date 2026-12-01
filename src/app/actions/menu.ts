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

export async function renameMenuCategory(
  categoryId: string,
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
    .update({ name })
    .eq("id", categoryId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) return { error: userFacingError(error, "Impossible de renommer la catégorie."), values };

  revalidatePath("/dashboard/menu");
  return { error: null, savedAt: Date.now() };
}

export async function deleteMenuCategory(categoryId: string): Promise<{ error: string | null }> {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { count } = await supabase
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("category_id", categoryId)
    .eq("restaurant_id", restaurant.restaurantId);

  if ((count ?? 0) > 0) {
    return { error: "Videz d’abord la catégorie (supprimez ou déplacez ses plats)." };
  }

  const { error } = await supabase
    .from("menu_categories")
    .delete()
    .eq("id", categoryId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) return { error: userFacingError(error, "Impossible de supprimer la catégorie.") };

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

export async function toggleMenuItemAvailability(
  itemId: string,
  isAvailable: boolean,
): Promise<{ error: string | null }> {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ is_available: isAvailable })
    .eq("id", itemId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) {
    return { error: userFacingError(error, "Impossible de mettre à jour la disponibilité.") };
  }

  revalidatePath("/dashboard/menu");
  return { error: null };
}

export async function deleteMenuItem(itemId: string): Promise<{ error: string | null }> {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { error } = await supabase
    .from("menu_items")
    .delete()
    .eq("id", itemId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) {
    // order_items.item_id is ON DELETE RESTRICT once the dish has been ordered.
    if (error.code === "23503") {
      return {
        error:
          "Ce plat a déjà été commandé. Masquez-le (Indisponible) plutôt que de le supprimer.",
      };
    }
    return { error: userFacingError(error, "Impossible de supprimer le plat.") };
  }

  revalidatePath("/dashboard/menu");
  return { error: null };
}

async function assertOwnedItem(itemId: string) {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();
  const { data } = await supabase
    .from("menu_items")
    .select("id")
    .eq("id", itemId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();
  return data ? { restaurant, supabase } : null;
}

export async function addMenuVariant(
  itemId: string,
  formData: FormData,
): Promise<{ error: string | null }> {
  const owned = await assertOwnedItem(itemId);
  if (!owned) return { error: "Plat introuvable." };

  const name = String(formData.get("name") ?? "").trim();
  const price = Number(formData.get("price"));
  const isDefault = formData.get("isDefault") === "on";
  if (!name || Number.isNaN(price) || price < 0) {
    return { error: "Nom et prix valides requis." };
  }

  if (isDefault) {
    await owned.supabase.from("menu_variants").update({ is_default: false }).eq("item_id", itemId);
  }

  const { error } = await owned.supabase.from("menu_variants").insert({
    item_id: itemId,
    name,
    price,
    is_default: isDefault,
  });
  if (error) return { error: userFacingError(error, "Impossible d’ajouter la taille.") };
  revalidatePath("/dashboard/menu");
  return { error: null };
}

export async function deleteMenuVariant(variantId: string, itemId: string): Promise<{ error: string | null }> {
  const owned = await assertOwnedItem(itemId);
  if (!owned) return { error: "Plat introuvable." };

  const { error } = await owned.supabase
    .from("menu_variants")
    .delete()
    .eq("id", variantId)
    .eq("item_id", itemId);
  if (error) return { error: userFacingError(error, "Impossible de supprimer la taille.") };
  revalidatePath("/dashboard/menu");
  return { error: null };
}

export async function addMenuAddon(
  itemId: string,
  formData: FormData,
): Promise<{ error: string | null }> {
  const owned = await assertOwnedItem(itemId);
  if (!owned) return { error: "Plat introuvable." };

  const name = String(formData.get("name") ?? "").trim();
  const price = Number(formData.get("price"));
  if (!name || Number.isNaN(price) || price < 0) {
    return { error: "Nom et prix valides requis." };
  }

  const { error } = await owned.supabase.from("menu_addons").insert({
    item_id: itemId,
    name,
    price,
  });
  if (error) return { error: userFacingError(error, "Impossible d’ajouter le supplément.") };
  revalidatePath("/dashboard/menu");
  return { error: null };
}

export async function deleteMenuAddon(addonId: string, itemId: string): Promise<{ error: string | null }> {
  const owned = await assertOwnedItem(itemId);
  if (!owned) return { error: "Plat introuvable." };

  const { error } = await owned.supabase
    .from("menu_addons")
    .delete()
    .eq("id", addonId)
    .eq("item_id", itemId);
  if (error) return { error: userFacingError(error, "Impossible de supprimer le supplément.") };
  revalidatePath("/dashboard/menu");
  return { error: null };
}
