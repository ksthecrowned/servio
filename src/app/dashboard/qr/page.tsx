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

  const { data: branches } = await supabase
    .from("branches")
    .select("id, slug, name, restaurant_tables(id, label)")
    .eq("restaurant_id", restaurant.restaurantId);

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

      <p className="hidden text-center text-lg font-semibold print:block">
        {restaurant.restaurantName} — QR codes tables
      </p>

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
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={table.dataUrl}
                    alt={`QR code de ${table.label}`}
                    className="size-28 rounded print:size-32"
                  />
                  <p className="text-sm font-medium">{table.label}</p>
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
