import { AutoRefresh } from "@/components/auto-refresh";
import { BillCard } from "@/components/staff/bill-card";
import { BriefingBanner } from "@/components/staff/briefing-banner";
import { StaffAlerts } from "@/components/staff/staff-alerts";
import { formatCurrency } from "@/lib/currency";
import type { StaffAlert } from "@/lib/staff-alerts";
import { Button } from "@/components/ui/button";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffSession } from "@/lib/staff-session";
import { staffLogout } from "@/app/actions/staff-auth";

export default async function CashierPage() {
  const session = await requireStaffSession("cashier");
  const admin = createAdminClient();

  const briefings24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  let billQuery = admin
    .from("bills")
    .select("id, total_amount, table_sessions!bills_table_session_id_fkey(restaurant_tables!table_sessions_table_id_fkey(label))")
    .neq("status", "paid")
    .eq("restaurant_id", session.restaurantId)
    .order("created_at");

  let briefingQuery = admin
    .from("service_briefings")
    .select("id, content, sent_at, profiles(full_name)")
    .eq("restaurant_id", session.restaurantId)
    .gte("sent_at", briefings24h)
    .order("sent_at", { ascending: false })
    .limit(10);

  if (session.branchId) {
    billQuery = billQuery.eq("branch_id", session.branchId);
    briefingQuery = briefingQuery.eq("branch_id", session.branchId);
  }

  const [{ data: bills }, { data: rawBriefings }] = await Promise.all([billQuery, briefingQuery]);

  const briefings = (rawBriefings ?? []).map((b) => ({
    id: b.id,
    content: b.content,
    sent_at: b.sent_at ?? "",
    sent_by_name: (b.profiles as { full_name: string | null } | null)?.full_name ?? null,
  }));

  const cards = (bills ?? []).map((bill) => {
    const tableLabel =
      (bill.table_sessions as unknown as { restaurant_tables: { label: string } } | null)
        ?.restaurant_tables.label ?? "—";
    return { id: bill.id, total_amount: bill.total_amount, tableLabel, paymentQrDataUrl: null };
  });

  // Every bill waiting for payment rings the cashier once (1 beep).
  const alerts: StaffAlert[] = cards.map((bill) => ({
    key: `bill:${bill.id}`,
    kind: "bill",
    title: `Addition demandée — Table ${bill.tableLabel}`,
    body: formatCurrency(bill.total_amount),
  }));

  return (
    <div className="flex min-h-screen flex-col gap-6 bg-muted/20 p-4 sm:p-6">
      <AutoRefresh intervalMs={5000} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Caisse</h1>
          <p className="text-muted-foreground">{session.name}</p>
        </div>
        <form action={staffLogout}>
          <Button type="submit" variant="outline">
            Quitter
          </Button>
        </form>
      </div>

      <BriefingBanner briefings={briefings} />
      <StaffAlerts staffId={session.staffId} alerts={alerts} screenName="Caisse" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((bill) => (
          <BillCard key={bill.id} bill={bill} />
        ))}
        {cards.length === 0 && <p className="text-sm text-muted-foreground">Aucune addition en attente.</p>}
      </div>
    </div>
  );
}
