import QRCode from "qrcode";

import Link from "next/link";

import { NoBranchCallout } from "@/components/dashboard/no-branch-callout";
import { PrintButton } from "@/components/dashboard/print-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export default async function QrPage() {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const [{ data: branches }, { data: profile }] = await Promise.all([
    supabase
      .from("branches")
      .select("id, slug, name, restaurant_tables(id, label)")
      .eq("restaurant_id", restaurant.restaurantId),
    supabase
      .from("restaurants")
      .select("logo_url")
      .eq("id", restaurant.restaurantId)
      .maybeSingle(),
  ]);

  const branchCards = await Promise.all(
    (branches ?? []).map(async (branch) => {
      const tableQrs = await Promise.all(
        branch.restaurant_tables.map(async (table) => {
          const url = `${siteUrl()}/menu/${restaurant.restaurantSlug}/${branch.slug}/${table.id}`;
          const dataUrl = await QRCode.toDataURL(url, { margin: 1, width: 280 });
          return { id: table.id, label: table.label, url, dataUrl };
        }),
      );

      return { ...branch, tableQrs };
    }),
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold">QR codes</h1>
          <p className="text-muted-foreground">
            Chaque table a son propre QR code. Imprimez-les ou téléchargez-les un par un.
          </p>
        </div>
        <PrintButton label="Imprimer tous les QR" />
      </div>

      <div className="hidden flex-col items-center gap-2 print:flex">
        {profile?.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.logo_url}
            alt=""
            className="h-12 w-auto object-contain"
          />
        ) : null}
        <p className="text-center text-xl font-semibold">{restaurant.restaurantName}</p>
        <p className="text-sm text-muted-foreground">Scannez pour commander</p>
      </div>

      {branchCards.map((branch) => (
        <Card key={branch.id} className="print:break-inside-avoid print:border-0 print:shadow-none">
          <CardHeader className="print:px-0">
            <CardTitle className="text-base">{branch.name}</CardTitle>
          </CardHeader>
          <CardContent className="print:px-0">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3">
              {branch.tableQrs.map((table) => (
                <div
                  key={table.id}
                  className="flex flex-col items-center gap-2 rounded-md border p-4 text-center print:break-inside-avoid"
                >
                  {profile?.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={profile.logo_url}
                      alt=""
                      className="hidden h-8 w-auto object-contain print:block"
                    />
                  ) : null}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={table.dataUrl}
                    alt={`QR code de ${table.label}`}
                    className="size-28 rounded print:size-36"
                  />
                  <p className="text-base font-semibold print:text-lg">{table.label}</p>
                  <p className="hidden text-xs text-muted-foreground print:block">
                    {restaurant.restaurantName}
                  </p>
                  <p className="text-xs break-all text-muted-foreground print:hidden">{table.url}</p>
                  <a
                    href={table.dataUrl}
                    download={`${restaurant.restaurantSlug}-${table.label}.png`}
                    className="text-xs font-medium text-primary underline print:hidden"
                  >
                    Télécharger PNG
                  </a>
                </div>
              ))}
              {branch.tableQrs.length === 0 && (
                <div className="flex flex-col items-start gap-2">
                  <p className="text-sm text-muted-foreground">Aucune table pour cette succursale.</p>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/dashboard/tables">Ajouter une table</Link>
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
      {(!branches || branches.length === 0) && (
        <NoBranchCallout description="Créez une succursale, puis des tables, pour générer les QR codes." />
      )}
    </div>
  );
}
