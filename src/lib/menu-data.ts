import { averageRating } from "@/lib/guest-ui";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function getMenuData(restaurantSlug: string, branchSlug: string) {
  const supabase = await createClient();

  const { data: restaurant } = await supabase
    .from("restaurants")
    .select(
      "id, name, slug, logo_url, cover_image_url, description, cuisine_type, tax_percent, service_charge_percent",
    )
    .eq("slug", restaurantSlug)
    .eq("status", "active")
    .maybeSingle();

  if (!restaurant) return null;

  const { data: branch } = await supabase
    .from("branches")
    .select("id, name, slug")
    .eq("restaurant_id", restaurant.id)
    .eq("slug", branchSlug)
    .eq("is_active", true)
    .maybeSingle();

  if (!branch) return null;

  const { data: categories } = await supabase
    .from("menu_categories")
    .select(
      `id, name, sort_order,
       menu_items!menu_items_category_id_fkey(
         id, name, description, ingredients, image_url, base_price, is_veg, is_bestseller, is_available,
         menu_variants(id, name, price, is_default, sort_order),
         menu_addons(id, name, price, sort_order),
         menu_item_allergens(allergen_id, allergens(id, name, icon))
       )`,
    )
    .eq("restaurant_id", restaurant.id)
    .order("sort_order");

  const normalized = (categories ?? []).map((category) => ({
    ...category,
    menu_items: category.menu_items.map((item) => {
      const { menu_item_allergens, ...rest } = item;
      return {
        ...rest,
        allergens: menu_item_allergens
          .map((row) => row.allergens)
          .filter((allergen): allergen is { id: number; name: string; icon: string | null } => Boolean(allergen)),
      };
    }),
  }));

  return {
    restaurant,
    branch,
    categories: normalized,
  };
}

export async function resolveTable(branchId: string, tableId: string) {
  const supabase = await createClient();

  const { data: table } = await supabase
    .from("restaurant_tables")
    .select("id, label")
    .eq("id", tableId)
    .eq("branch_id", branchId)
    .maybeSingle();

  return table;
}

/**
 * Mean guest rating shown on the menu hero. Feedback is private to the
 * restaurant (RLS), so only the aggregate leaves the server.
 */
export async function getRestaurantRating(restaurantId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("feedback")
    .select("food_rating, service_rating, experience_rating")
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: false })
    .limit(500);
  return averageRating(data ?? []);
}
