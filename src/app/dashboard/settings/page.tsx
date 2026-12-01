import { AddBranchForm } from "@/components/dashboard/add-branch-form";
import { BranchActiveToggle } from "@/components/dashboard/branch-active-toggle";
import { EditBranchDialog } from "@/components/dashboard/edit-branch-dialog";
import { RestaurantSettingsForm } from "@/components/dashboard/restaurant-settings-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const [{ data }, { data: branches }] = await Promise.all([
    supabase
      .from("restaurants")
      .select(
        "name, phone, description, cuisine_type, website, instagram, tax_percent, service_charge_percent, logo_url, cover_image_url",
      )
      .eq("id", restaurant.restaurantId)
      .single(),
    supabase
      .from("branches")
      .select("id, name, slug, address, is_active")
      .eq("restaurant_id", restaurant.restaurantId)
      .order("name"),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Paramètres</h1>
        <p className="text-muted-foreground">Profil du restaurant, succursales, taxes et frais de service.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profil</CardTitle>
        </CardHeader>
        <CardContent>
          {data ? (
            <RestaurantSettingsForm restaurant={data} restaurantId={restaurant.restaurantId} />
          ) : null}
        </CardContent>
      </Card>

      <Card id="branches">
        <CardHeader className="border-b">
          <CardTitle className="text-base">Succursales</CardTitle>
          <CardDescription>
            Chaque succursale a ses tables, son personnel et ses QR codes. Désactiver une succursale
            la retire des écrans de service sans supprimer l’historique.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5 pt-5">
          <AddBranchForm />

          <div className="flex flex-col gap-2">
            {(branches ?? []).map((branch) => (
              <div
                key={branch.id}
                className="flex flex-col gap-2 border-b py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{branch.name}</p>
                    <Badge variant={branch.is_active ? "brand" : "outline"}>
                      {branch.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    /{branch.slug}
                    {branch.address ? ` · ${branch.address}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <EditBranchDialog branch={branch} />
                  <BranchActiveToggle branchId={branch.id} isActive={branch.is_active} />
                </div>
              </div>
            ))}
            {(!branches || branches.length === 0) && (
              <p className="text-sm text-muted-foreground">
                Aucune succursale pour l’instant. Ajoutez-en une ci-dessus.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
