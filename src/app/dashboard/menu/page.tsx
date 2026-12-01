import Link from "next/link";

import { formatCurrency } from "@/lib/currency";
import { removeDailySpecial } from "@/app/actions/daily-specials";
import { AddCategoryForm } from "@/components/dashboard/add-category-form";
import { AddDailySpecialForm } from "@/components/dashboard/add-daily-special-form";
import { AddItemForm } from "@/components/dashboard/add-item-form";
import { EditMenuItemDialog } from "@/components/dashboard/edit-menu-item-dialog";
import { ItemModifiersDialog } from "@/components/dashboard/item-modifiers-dialog";
import { DeleteMenuItemButton } from "@/components/dashboard/delete-menu-item-button";
import { MenuAvailabilityToggle } from "@/components/dashboard/menu-availability-toggle";
import { NoBranchCallout } from "@/components/dashboard/no-branch-callout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";

export default async function MenuPage() {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const today = new Date().toISOString().slice(0, 10);

  const [{ data: categories }, { data: branches }, { data: specials }] = await Promise.all([
    supabase
      .from("menu_categories")
      .select(
        `id, name,
         menu_items!menu_items_category_id_fkey(
           id, category_id, name, description, ingredients, base_price,
           is_veg, is_bestseller, is_available, image_url,
           menu_item_allergens(allergen_id),
           menu_variants(id, name, price, is_default, sort_order),
           menu_addons(id, name, price, sort_order)
         )`,
      )
      .eq("restaurant_id", restaurant.restaurantId)
      .order("sort_order"),
    supabase
      .from("branches")
      .select("id, name")
      .eq("restaurant_id", restaurant.restaurantId)
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("daily_specials")
      .select("id, name, description, price, image_url, is_available, branch_id, branches(name)")
      .eq("restaurant_id", restaurant.restaurantId)
      .eq("valid_date", today)
      .order("created_at"),
  ]);

  const categoryOptions = (categories ?? []).map(({ id, name }) => ({ id, name }));
  const branchOptions = (branches ?? []).map(({ id, name }) => ({ id, name }));
  const showBranchName = branchOptions.length > 1;

  const categoriesWithAllergens = (categories ?? []).map((category) => ({
    ...category,
    menu_items: category.menu_items.map((item) => ({
      ...item,
      allergen_ids: item.menu_item_allergens.map((row) => row.allergen_id),
      menu_variants: [...item.menu_variants].sort((a, b) => a.sort_order - b.sort_order),
      menu_addons: [...item.menu_addons].sort((a, b) => a.sort_order - b.sort_order),
    })),
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Menu</h1>
        <p className="text-muted-foreground">
          Gérez vos catégories, vos plats, leurs prix, photos et disponibilité.
        </p>
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-base">Plats du jour</CardTitle>
          <p className="text-sm text-muted-foreground">
            Affichés en tête de menu ce soir. Expirent automatiquement à minuit.
          </p>
        </CardHeader>
        <CardContent className="pt-5">
          {branchOptions.length > 0 ? (
            <div className="flex flex-col gap-4">
              {(specials ?? []).length > 0 ? (
                <div className="flex flex-col gap-2">
                  {(specials ?? []).map((special) => (
                    <div
                      key={special.id}
                      className="flex items-center justify-between gap-4 rounded-lg border px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {special.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={special.image_url}
                            alt=""
                            className="size-10 shrink-0 rounded-md border object-cover"
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className="truncate font-medium">{special.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatCurrency(special.price)}
                            {showBranchName && special.branches
                              ? ` · ${(special.branches as { name: string }).name}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      <form
                        action={removeDailySpecial.bind(null, special.id)}
                        className="shrink-0"
                      >
                        <Button type="submit" variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                          Retirer
                        </Button>
                      </form>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Aucun plat du jour ce soir.</p>
              )}

              <AddDailySpecialForm branches={branchOptions} restaurantId={restaurant.restaurantId} />
            </div>
          ) : (
            <NoBranchCallout description="Créez une succursale pour publier des plats du jour par site." />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ajouter une catégorie</CardTitle>
          </CardHeader>
          <CardContent>
            <AddCategoryForm />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ajouter un élément</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryOptions.length > 0 ? (
              <AddItemForm categories={categoryOptions} restaurantId={restaurant.restaurantId} />
            ) : (
              <p className="text-sm text-muted-foreground">Créez d’abord une catégorie.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col gap-4">
        {categoriesWithAllergens.map((category) => (
          <Card key={category.id}>
            <CardHeader className="border-b">
              <CardTitle className="text-base">{category.name}</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {category.menu_items.length === 0 && (
                <p className="px-6 py-5 text-sm text-muted-foreground">Aucun élément pour le moment.</p>
              )}

              {category.menu_items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 border-b p-4 last:border-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    {item.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="size-16 shrink-0 rounded-lg border object-cover"
                      />
                    ) : (
                      <div className="flex size-16 shrink-0 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
                        Photo
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`size-2.5 rounded-sm border ${item.is_veg ? "border-green-600 bg-green-600" : "border-red-600 bg-red-600"}`}
                          title={item.is_veg ? "Végétarien" : "Non végétarien"}
                        />
                        <span className="font-medium">{item.name}</span>
                        {item.is_bestseller && <Badge>Best-seller</Badge>}
                        {!item.is_available && <Badge variant="outline">Indisponible</Badge>}
                        {item.allergen_ids.length > 0 ? (
                          <Badge variant="outline">{item.allergen_ids.length} allergène{item.allergen_ids.length > 1 ? "s" : ""}</Badge>
                        ) : null}
                        {item.menu_variants.length > 0 ? (
                          <Badge variant="outline">{item.menu_variants.length} taille{item.menu_variants.length > 1 ? "s" : ""}</Badge>
                        ) : null}
                        {item.menu_addons.length > 0 ? (
                          <Badge variant="outline">{item.menu_addons.length} extra{item.menu_addons.length > 1 ? "s" : ""}</Badge>
                        ) : null}
                      </div>

                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {item.description || "Aucune description renseignée."}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                        <span className="font-semibold">{formatCurrency(item.base_price)}</span>
                        <span className="text-muted-foreground">
                          {item.is_veg ? "Végétarien" : "Non végétarien"}
                        </span>
                        <span className={item.is_available ? "text-foreground" : "text-muted-foreground"}>
                          {item.is_available ? "Disponible" : "Masqué du menu"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 self-end sm:self-center">
                    <MenuAvailabilityToggle
                      itemId={item.id}
                      itemName={item.name}
                      isAvailable={item.is_available}
                    />
                    <ItemModifiersDialog
                      itemId={item.id}
                      itemName={item.name}
                      variants={item.menu_variants}
                      addons={item.menu_addons}
                    />
                    <EditMenuItemDialog
                      item={item}
                      categories={categoryOptions}
                      restaurantId={restaurant.restaurantId}
                    />
                    <DeleteMenuItemButton itemId={item.id} itemName={item.name} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}

        {categoriesWithAllergens.length === 0 && (
          <Card>
            <CardContent className="flex flex-col gap-4 py-8">
              <div>
                <p className="font-medium">Votre menu est vide</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  En trois étapes : créez une catégorie, ajoutez un plat, puis imprimez les QR des
                  tables.
                </p>
              </div>
              <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
                <li>Ajoutez une catégorie ci-dessus (ex. Entrées, Plats).</li>
                <li>Ajoutez votre premier plat avec photo et prix.</li>
                <li>
                  Générez les QR dans{" "}
                  <Link href="/dashboard/qr" className="underline underline-offset-4">
                    QR codes
                  </Link>
                  .
                </li>
              </ol>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
