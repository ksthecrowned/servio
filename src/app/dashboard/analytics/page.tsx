import Link from "next/link";

import { AnalyticsExportButton } from "@/components/dashboard/analytics-export-button";
import { RevenueSparkline } from "@/components/dashboard/revenue-sparkline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/currency";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

type OrderRow = {
  status: string;
  total_amount: number | string;
  discount_amount: number | string;
  created_at: string;
  customer_id: string | null;
  coupon_id: string | null;
  order_items: { item_name: string; quantity: number }[] | null;
};

type CouponRow = {
  code: string;
  times_used: number;
  offers: { name: string } | null;
};

type PeriodKey = "today" | "7d" | "30d";

const PERIODS: { value: PeriodKey; label: string }[] = [
  { value: "today", label: "Aujourd’hui" },
  { value: "7d", label: "7 jours" },
  { value: "30d", label: "30 jours" },
];

function money(value: number | string) {
  return Number(value) || 0;
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function periodWindow(period: PeriodKey, now = new Date()) {
  const today = startOfDay(now);
  if (period === "today") {
    return { sinceMs: today.getTime(), days: 1, label: "aujourd’hui" };
  }
  if (period === "7d") {
    return {
      sinceMs: today.getTime() - 6 * 24 * 60 * 60 * 1000,
      days: 7,
      label: "7 derniers jours",
    };
  }
  return {
    sinceMs: today.getTime() - 29 * 24 * 60 * 60 * 1000,
    days: 30,
    label: "30 derniers jours",
  };
}

function dailyRevenueSeries(billable: OrderRow[], days: number, today: Date) {
  const series = Array.from({ length: days }, () => 0);
  for (const order of billable) {
    const created = startOfDay(new Date(order.created_at));
    const diffDays = Math.round((today.getTime() - created.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays < 0 || diffDays >= days) continue;
    series[days - 1 - diffDays] += money(order.total_amount);
  }
  return series;
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const { period: rawPeriod } = await searchParams;
  const period: PeriodKey =
    rawPeriod === "today" || rawPeriod === "7d" || rawPeriod === "30d" ? rawPeriod : "7d";

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const [
    { data: orders, error: ordersError },
    { count: customerCount },
    { data: coupons },
    { data: feedbackRows },
  ] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "status, total_amount, discount_amount, created_at, customer_id, coupon_id, order_items(item_name, quantity)",
      )
      .eq("restaurant_id", restaurant.restaurantId)
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", restaurant.restaurantId),
    supabase
      .from("coupons")
      .select("code, times_used, offers(name)")
      .eq("restaurant_id", restaurant.restaurantId)
      .order("times_used", { ascending: false }),
    supabase
      .from("feedback")
      .select(
        "food_rating, service_rating, experience_rating, ambiance, value_for_money, would_recommend, improvement_text, created_at",
      )
      .eq("restaurant_id", restaurant.restaurantId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const rows = (orders ?? []) as OrderRow[];
  const billable = rows.filter((order) => order.status !== "cancelled");
  const now = new Date();
  const today = startOfDay(now);
  const { sinceMs, days, label: periodLabel } = periodWindow(period, now);

  const inPeriod = <T extends { created_at: string }>(list: T[]) =>
    list.filter((row) => new Date(row.created_at).getTime() >= sinceMs);

  const billablePeriod = inPeriod(billable);
  const rowsPeriod = inPeriod(rows);
  const periodRevenue = billablePeriod.reduce((sum, order) => sum + money(order.total_amount), 0);
  const sparkValues = dailyRevenueSeries(billablePeriod, days, today);

  const statusCount = (status: string) =>
    rowsPeriod.filter((order) => order.status === status).length;

  const sold = new Map<string, number>();
  for (const order of billablePeriod) {
    for (const item of order.order_items ?? []) {
      sold.set(item.item_name, (sold.get(item.item_name) ?? 0) + item.quantity);
    }
  }
  const ranked = [...sold.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const ordersByCustomer = new Map<string, number>();
  for (const order of rowsPeriod) {
    if (!order.customer_id) continue;
    ordersByCustomer.set(order.customer_id, (ordersByCustomer.get(order.customer_id) ?? 0) + 1);
  }
  let firstTime = 0;
  let returning = 0;
  for (const count of ordersByCustomer.values()) {
    if (count > 1) returning += 1;
    else firstTime += 1;
  }

  const couponOrders = billablePeriod.filter((order) => order.coupon_id);
  const discountGiven = couponOrders.reduce((sum, order) => sum + money(order.discount_amount), 0);
  const couponRevenue = couponOrders.reduce((sum, order) => sum + money(order.total_amount), 0);
  const couponRows = (coupons ?? []) as unknown as CouponRow[];

  function avg(values: (number | null | undefined)[]) {
    const nums = values.filter((v): v is number => typeof v === "number");
    if (nums.length === 0) return null;
    return nums.reduce((sum, n) => sum + n, 0) / nums.length;
  }

  const feedbackAll = feedbackRows ?? [];
  const feedback = inPeriod(feedbackAll);
  const foodAvg = avg(feedback.map((f) => f.food_rating));
  const serviceAvg = avg(feedback.map((f) => f.service_rating));
  const experienceAvg = avg(feedback.map((f) => f.experience_rating));
  const ambianceAvg = avg(feedback.map((f) => f.ambiance));
  const valueAvg = avg(feedback.map((f) => f.value_for_money));
  const recommendYes = feedback.filter((f) => f.would_recommend === true).length;
  const recommendNo = feedback.filter((f) => f.would_recommend === false).length;
  const verbatims = feedback
    .filter((f) => f.improvement_text?.trim())
    .slice(0, 8)
    .map((f) => f.improvement_text!.trim());

  function score(value: number | null) {
    return value == null ? "—" : value.toFixed(1).replace(".", ",");
  }

  const emptySales = billablePeriod.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Statistiques</h1>
          <p className="text-muted-foreground">
            {restaurant.restaurantName} · source : jusqu’à 1 000 dernières commandes
          </p>
        </div>
        <AnalyticsExportButton
          filename={`servio-stats-${period}-${restaurant.restaurantSlug}.csv`}
          rows={[
            ["metric", "value"],
            ["periode", periodLabel],
            ["chiffre_affaires", String(periodRevenue)],
            ["commandes_total", String(rowsPeriod.length)],
            ["commandes_terminees", String(statusCount("completed"))],
            ["commandes_annulees", String(statusCount("cancelled"))],
            ["clients_premiere", String(firstTime)],
            ["clients_fideles", String(returning)],
            ["reductions_accordees", String(discountGiven)],
            ...ranked.slice(0, 10).map(([name, qty]) => [`plat:${name}`, String(qty)]),
          ]}
        />
      </div>

      <div
        role="tablist"
        aria-label="Période"
        className="flex flex-wrap gap-2"
      >
        {PERIODS.map((option) => {
          const active = period === option.value;
          return (
            <Link
              key={option.value}
              role="tab"
              aria-selected={active}
              href={`/dashboard/analytics?period=${option.value}`}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
              )}
            >
              {option.label}
            </Link>
          );
        })}
      </div>

      {ordersError ? (
        <p className="text-sm text-destructive">{ordersError.message}</p>
      ) : null}

      {emptySales && !ordersError ? (
        <p className="text-sm text-muted-foreground">
          Pas encore de ventes sur {periodLabel} — les stats apparaîtront après les premières
          commandes QR.
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Chiffre d’affaires</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-3xl font-semibold">{formatCurrency(periodRevenue)}</p>
            <p className="text-xs text-muted-foreground">{periodLabel}</p>
            <RevenueSparkline
              values={sparkValues}
              label={`Chiffre d’affaires par jour sur ${periodLabel}`}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Commandes</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Stat label="Total période" value={String(rowsPeriod.length)} />
            <Stat label="Terminées" value={String(statusCount("completed"))} />
            <Stat label="Annulées" value={String(statusCount("cancelled"))} />
            <Stat
              label="À confirmer"
              value={String(statusCount("awaiting_waiter"))}
            />
            <Stat label="En cuisine" value={String(statusCount("pending"))} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Plats les plus vendus</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {ranked.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun plat vendu sur cette période.</p>
            ) : (
              ranked.slice(0, 5).map(([name, quantity]) => (
                <Stat key={name} label={name} value={String(quantity)} />
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Clients</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Stat label="Enregistrés (total)" value={String(customerCount ?? 0)} />
            <Stat label="Première commande" value={String(firstTime)} />
            <Stat label="Clients fidèles" value={String(returning)} />
          </CardContent>
        </Card>

        <Card className="sm:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Offres</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Stat label="Réductions accordées" value={formatCurrency(discountGiven)} />
            <Stat label="CA avec code promo" value={formatCurrency(couponRevenue)} />
            {couponRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun code promo pour l’instant.</p>
            ) : (
              couponRows.map((coupon) => (
                <Stat
                  key={coupon.code}
                  label={coupon.offers?.name ? `${coupon.code} · ${coupon.offers.name}` : coupon.code}
                  value={`${coupon.times_used} utilisation${coupon.times_used > 1 ? "s" : ""}`}
                />
              ))
            )}
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">Avis clients</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {feedback.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Aucun avis sur cette période. Les feedbacks post-paiement apparaîtront ici.
              </p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Stat label="Avis reçus" value={String(feedback.length)} />
                  <Stat label="Nourriture (moy.)" value={score(foodAvg)} />
                  <Stat label="Service (moy.)" value={score(serviceAvg)} />
                  <Stat label="Expérience (moy.)" value={score(experienceAvg)} />
                  <Stat label="Cadre (moy.)" value={score(ambianceAvg)} />
                  <Stat label="Qualité-prix (moy.)" value={score(valueAvg)} />
                  <Stat
                    label="Recommanderaient"
                    value={
                      recommendYes + recommendNo === 0
                        ? "—"
                        : `${recommendYes}/${recommendYes + recommendNo}`
                    }
                  />
                </div>
                {verbatims.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm font-medium">À améliorer</p>
                    <ul className="space-y-2">
                      {verbatims.map((text) => (
                        <li
                          key={text}
                          className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground"
                        >
                          « {text} »
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b pb-2 last:border-0 last:pb-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );
}
