import Link from "next/link";

import { AutoRefresh } from "@/components/auto-refresh";
import { NoBranchCallout } from "@/components/dashboard/no-branch-callout";
import { SendBriefingForm } from "@/components/dashboard/send-briefing-form";
import { SetupChecklist } from "@/components/dashboard/setup-checklist";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { buildSetupChecklist } from "@/lib/setup-checklist";
import { loadPlanAccess } from "@/lib/subscription";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/currency";
import { requestAge } from "@/lib/request-status";
import { ORDER_STATUS_LABEL } from "@/lib/labels";

export default async function DashboardOverviewPage() {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const briefings24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [
    { count: pendingOrders },
    { count: activeTables },
    { data: todayOrders },
    { data: recentOrders },
    { data: branches },
    { data: recentBriefings },
    access,
    { count: tableCount },
    { count: menuItemCount },
    { data: brandingProfile },
    { count: offerCount },
  ] = await Promise.all([
      supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("restaurant_id", restaurant.restaurantId)
        .in("status", ["awaiting_waiter", "pending", "accepted", "preparing"]),
      supabase
        .from("restaurant_tables")
        .select("id, branches!inner(restaurant_id)", { count: "exact", head: true })
        .eq("branches.restaurant_id", restaurant.restaurantId)
        .neq("status", "available"),
      supabase
        .from("orders")
        .select("total_amount, status")
        .eq("restaurant_id", restaurant.restaurantId)
        .gte("created_at", todayStart.toISOString()),
      supabase
        .from("orders")
        .select("id, order_number, status, total_amount, order_items(item_name, quantity)")
        .eq("restaurant_id", restaurant.restaurantId)
        .order("created_at", { ascending: false })
        .limit(8),
      supabase
        .from("branches")
        .select("id, name")
        .eq("restaurant_id", restaurant.restaurantId)
        .eq("is_active", true)
        .order("name"),
      supabase
        .from("service_briefings")
        .select("id, content, sent_at, profiles(full_name)")
        .eq("restaurant_id", restaurant.restaurantId)
        .gte("sent_at", briefings24h)
        .order("sent_at", { ascending: false })
        .limit(10),
      loadPlanAccess(supabase, restaurant.restaurantId),
      supabase
        .from("restaurant_tables")
        .select("id, branches!inner(restaurant_id)", { count: "exact", head: true })
        .eq("branches.restaurant_id", restaurant.restaurantId),
      supabase
        .from("menu_items")
        .select("id", { count: "exact", head: true })
        .eq("restaurant_id", restaurant.restaurantId),
      supabase
        .from("restaurants")
        .select("logo_url, cover_image_url")
        .eq("id", restaurant.restaurantId)
        .maybeSingle(),
      supabase
        .from("offers")
        .select("id", { count: "exact", head: true })
        .eq("restaurant_id", restaurant.restaurantId),
    ]);

  const setupSteps = buildSetupChecklist({
    tableCount: tableCount ?? 0,
    menuItemCount: menuItemCount ?? 0,
    hasBranding: Boolean(brandingProfile?.logo_url || brandingProfile?.cover_image_url),
    offerCount: offerCount ?? 0,
  });

  const todayRevenue = (todayOrders ?? [])
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total_amount, 0);

  const branchOptions = (branches ?? []).map(({ id, name }) => ({ id, name }));

  const briefings = (recentBriefings ?? []).map((b) => ({
    id: b.id,
    content: b.content,
    sent_at: b.sent_at ?? "",
    sent_by_name: (b.profiles as { full_name: string | null } | null)?.full_name ?? null,
  }));

  const stats = [
    { label: "Commandes du jour", value: todayOrders?.length ?? 0 },
    { label: "Commandes en cours", value: pendingOrders ?? 0 },
    { label: "Tables occupées", value: activeTables ?? 0 },
    { label: "Chiffre d’affaires du jour", value: formatCurrency(todayRevenue) },
  ];

  return (
    <div className="flex flex-col gap-6">
      <AutoRefresh intervalMs={8000} />
      <div>
        <h1 className="text-2xl font-semibold">Bonjour</h1>
        <p className="text-muted-foreground">{restaurant.restaurantName} — vue en direct</p>
      </div>

      <SetupChecklist restaurantId={restaurant.restaurantId} steps={setupSteps} />

      {access.isTrial && (
        <div
          className={
            access.trialExpired
              ? "rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm"
              : "rounded-lg border bg-muted/40 p-4 text-sm"
          }
        >
          {access.trialExpired ? (
            <>
              <p className="font-medium">Votre essai gratuit est terminé.</p>
              <p className="text-muted-foreground">
                Les modèles premium et les fonctions Business sont verrouillés jusqu’au choix d’une
                formule. Contactez Servio pour vous abonner.
              </p>
            </>
          ) : (
            <>
              <p className="font-medium">{trialLabel(access.trialDaysLeft)}</p>
              <p className="text-muted-foreground">Toutes les fonctions Business sont incluses pendant l’essai.</p>
            </>
          )}
        </div>
      )}

      {access.renewalDue && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm">
          <p className="font-medium">Votre abonnement est à renouveler.</p>
          <p className="text-muted-foreground">
            {access.effectiveTier === "starter"
              ? "Les fonctions de votre formule sont verrouillées jusqu’au renouvellement. Contactez Servio pour régler votre abonnement."
              : "Votre formule reste active quelques jours, le temps de régler votre abonnement auprès de Servio."}
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="text-base">Briefing de service</CardTitle>
          <p className="text-sm text-muted-foreground">
            Envoyez un message à tout le staff actif. Visible sur les écrans cuisine, salle et caisse.
          </p>
        </CardHeader>
        <CardContent className="pt-5">
          {branchOptions.length > 0 ? (
            <div className="flex flex-col gap-5">
              <SendBriefingForm branches={branchOptions} />

              {briefings.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Dernières 24 heures
                  </p>
                  {briefings.map((b) => (
                    <div key={b.id} className="rounded-lg border bg-muted/30 px-4 py-3">
                      <p className="text-sm">{b.content}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {b.sent_by_name ?? "Manager"} · {b.sent_at ? requestAge(b.sent_at) : ""}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <NoBranchCallout description="Créez une succursale pour envoyer un briefing à l’équipe." />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
          <CardTitle>Commandes en direct</CardTitle>
          <Link
            href="/dashboard/orders"
            className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Voir tout →
          </Link>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {(recentOrders ?? []).map((order) => (
            <Link
              key={order.id}
              href="/dashboard/orders"
              className="flex items-center justify-between border-b py-2 last:border-0 hover:bg-muted/40"
            >
              <div>
                <p className="font-medium">Commande n° {order.order_number}</p>
                <p className="text-xs text-muted-foreground">
                  {order.order_items.map((i) => `${i.item_name} × ${i.quantity}`).join(", ")}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-medium">{formatCurrency(order.total_amount)}</span>
                <Badge>{ORDER_STATUS_LABEL[order.status]}</Badge>
              </div>
            </Link>
          ))}
          {(!recentOrders || recentOrders.length === 0) && (
            <p className="text-sm text-muted-foreground">
              Aucune commande pour l’instant.{" "}
              <Link href="/dashboard/qr" className="underline underline-offset-4">
                Imprimez les QR codes
              </Link>{" "}
              des tables pour commencer.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function trialLabel(daysLeft: number | null): string {
  if (daysLeft === null) return "Essai gratuit";
  if (daysLeft <= 1) return "Essai gratuit : dernier jour";
  return `Essai gratuit : ${daysLeft} jours restants`;
}
