import { averageRating } from "@/lib/guest-ui";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { MenuItemForCart } from "@/lib/cart-types";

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

  // Prefer the full select (ingredients + allergens). If those migrations are
  // not applied yet, fall back so the guest menu still renders.
  const fullSelect = `id, name, sort_order,
       menu_items!menu_items_category_id_fkey(
         id, name, description, ingredients, image_url, base_price, is_veg, is_bestseller, is_available,
         menu_variants(id, name, price, is_default, sort_order),
         menu_addons(id, name, price, sort_order),
         menu_item_allergens(allergen_id, allergens(id, name, icon))
       )`;
  const basicSelect = `id, name, sort_order,
       menu_items!menu_items_category_id_fkey(
         id, name, description, image_url, base_price, is_veg, is_bestseller, is_available,
         menu_variants(id, name, price, is_default, sort_order),
         menu_addons(id, name, price, sort_order)
       )`;

  let { data: categories, error } = await supabase
    .from("menu_categories")
    .select(fullSelect)
    .eq("restaurant_id", restaurant.id)
    .order("sort_order");

  if (error) {
    const fallback = await supabase
      .from("menu_categories")
      .select(basicSelect)
      .eq("restaurant_id", restaurant.id)
      .order("sort_order");
    categories = fallback.data as typeof categories;
  }

  const normalized = (categories ?? []).map((category) => ({
    ...category,
    menu_items: category.menu_items.map((item) => {
      const raw = item as typeof item & {
        menu_item_allergens?: { allergens: { id: number; name: string; icon: string | null } | null }[];
        ingredients?: string | null;
      };
      const { menu_item_allergens, ...rest } = raw;
      return {
        ...rest,
        ingredients: rest.ingredients ?? null,
        allergens: (menu_item_allergens ?? [])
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

export async function getDailySpecials(branchId: string): Promise<MenuItemForCart[]> {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data } = await supabase
    .from("daily_specials")
    .select("id, name, description, price, image_url")
    .eq("branch_id", branchId)
    .eq("valid_date", today)
    .eq("is_available", true)
    .order("created_at");

  return (data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    ingredients: null,
    image_url: s.image_url,
    base_price: s.price,
    is_veg: false,
    is_bestseller: false,
    is_available: true,
    allergens: [],
    menu_variants: [],
    menu_addons: [],
  }));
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
