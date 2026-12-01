"use client";

import { CalendarDays, UtensilsCrossed } from "lucide-react";
import { useState, useTransition } from "react";

import {
  claimScannedTable,
  claimWaiterRequest,
  markTableCleared,
  markTableGreeted,
  resolveWaiterRequest,
  transferWaiterRequest,
} from "@/app/actions/staff-ops";
import { updateReservationStatusStaff } from "@/app/actions/reservations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AwaitingOrderCard } from "@/components/staff/awaiting-order-card";
import { ReadyOrderCard } from "@/components/staff/ready-order-card";
import { StaffOrderSheet } from "@/components/staff/staff-order-sheet";
import { Card, CardContent } from "@/components/ui/card";
import { isRequestLate, requestAge, requestDetail, requestTitle } from "@/lib/request-status";
import type { FloorRequest, FloorTable, WaiterFloor } from "@/lib/waiter-floor";

export type AwaitingOrder = {
  id: string;
  order_number: number;
  total_amount: number;
  tableLabel: string | null;
  note: string | null;
  order_items: {
    id: string;
    item_name: string;
    variant_name: string | null;
    quantity: number;
    unit_price: number;
    special_instructions: string | null;
    addon_selection: { name?: string; price?: number }[] | null;
  }[];
};

export type WaiterColleague = { id: string; name: string };

export type WaiterReservation = {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  party_size: number;
  reserved_at: string;
  notes: string | null;
  status: string;
};

const TABLE_STATUS: Record<string, string> = {
  available: "Libre",
  occupied: "Occupée",
  order_pending: "Commande",
  preparing: "En préparation",
  ready: "Prête",
  bill_requested: "Addition",
  cleaning: "À débarrasser",
};

function tableLine(label: string) {
  return /^table\b/i.test(label) ? label : `Table ${label}`;
}

const RESERVATION_STATUS_LABEL: Record<string, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  seated: "Installée",
};

function formatReservationTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export function WaiterBoard({
  staffId,
  floor,
  colleagues,
  reservations = [],
  awaitingOrders = [],
}: {
  staffId: string;
  floor: WaiterFloor;
  colleagues: WaiterColleague[];
  reservations?: WaiterReservation[];
  awaitingOrders?: AwaitingOrder[];
}) {
  const hasMyTables = floor.tables.some((table) => table.mine);
  const [orderSheetTable, setOrderSheetTable] = useState<{ id: string; label: string } | null>(null);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h2 className="font-medium">
          À confirmer{awaitingOrders.length > 0 ? ` (${awaitingOrders.length})` : ""}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {awaitingOrders.map((order) => (
            <AwaitingOrderCard key={order.id} order={order} />
          ))}
        </div>
        {awaitingOrders.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Aucune commande client en attente de validation.
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">Salle</h2>
        <p className="text-sm text-muted-foreground">
          {hasMyTables
            ? "Les tables scannées sans serveur sont proposées à toute l’équipe — prenez celles que vous servez."
            : "Aucune table attitrée : dès qu’un client scanne, prenez la table avec « C’est ma table »."}
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {floor.tables.map((table) => (
            <FloorTableCard
              key={table.id}
              table={table}
              onOrder={() => setOrderSheetTable({ id: table.id, label: table.label })}
            />
          ))}
          {floor.tables.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aucune table sur cette salle.</p>
          ) : null}
        </div>
      </section>

      <RequestSection
        title="En retard"
        empty=""
        requests={floor.late}
        staffId={staffId}
        colleagues={colleagues}
        emphasize
      />

      <section className="flex flex-col gap-3">
        <h2 className="font-medium">
          À servir{floor.toServe.length > 0 ? ` (${floor.toServe.length})` : ""}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {floor.toServe.map((order) => (
            <ReadyOrderCard
              key={order.id}
              order={{
                id: order.id,
                order_number: order.order_number,
                tableLabel: order.tableLabel,
                order_items: order.items,
              }}
              note={order.mine ? null : `Table de ${order.tableWaiterName ?? "un collègue"}`}
            />
          ))}
        </div>
        {floor.toServe.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune commande prête en cuisine.</p>
        ) : null}
      </section>

      <RequestSection
        title="Mes tables · nouvelles demandes"
        empty="Aucune nouvelle demande."
        requests={floor.myNew}
        staffId={staffId}
        colleagues={colleagues}
      />
      <RequestSection
        title="Mes tables · en cours"
        empty="Aucune demande en cours."
        requests={floor.myActive}
        staffId={staffId}
        colleagues={colleagues}
      />
      <RequestSection
        title="Autres tables"
        empty=""
        requests={floor.others}
        staffId={staffId}
        colleagues={colleagues}
        emphasize
      />

      {reservations.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-medium">
            Réservations du jour ({reservations.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {reservations.map((r) => (
              <ReservationCard key={r.id} reservation={r} />
            ))}
          </div>
        </section>
      )}

      {orderSheetTable && (
        <StaffOrderSheet
          tableId={orderSheetTable.id}
          tableLabel={orderSheetTable.label}
          onClose={() => setOrderSheetTable(null)}
          onOrdered={() => setOrderSheetTable(null)}
        />
      )}
    </div>
  );
}

function scanAge(scannedAt: string): { mins: number; level: "info" | "warn" | "urgent" } {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(scannedAt).getTime()) / 60000));
  const level = mins >= 10 ? "urgent" : mins >= 5 ? "warn" : "info";
  return { mins, level };
}

function FloorTableCard({ table, onOrder }: { table: FloorTable; onOrder: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toClear = table.status === "cleaning";
  const scan = table.scannedAt ? scanAge(table.scannedAt) : null;
  const canOrder = ["occupied", "order_pending", "preparing", "ready", "bill_requested"].includes(table.status);

  function run(action: () => Promise<{ error: string | null }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      setError(result.error);
    });
  }

  return (
    <Card className={table.mine ? "border-brand" : undefined}>
      <CardContent className="flex flex-col gap-1 pt-5">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium">{tableLine(table.label)}</p>
          {table.openCount > 0 ? <Badge>{table.openCount}</Badge> : null}
        </div>
        <p className={toClear ? "text-xs font-medium text-destructive" : "text-xs text-muted-foreground"}>
          {TABLE_STATUS[table.status] ?? table.status}
        </p>
        {scan ? (
          <p
            className={
              scan.level === "urgent"
                ? "text-xs font-medium text-destructive"
                : scan.level === "warn"
                  ? "text-xs font-medium text-orange-500"
                  : "text-xs text-muted-foreground"
            }
          >
            {scan.mins < 1 ? "Scannée à l'instant" : `Scannée il y a ${scan.mins} min`}
          </p>
        ) : null}
        <p className={table.mine ? "text-xs font-medium text-brand" : "text-xs text-muted-foreground"}>
          {table.mine ? "Ma table" : (table.assigneeName ?? "Sans serveur attitré")}
        </p>
        {toClear ? (
          <Button
            size="sm"
            variant="outline"
            className="mt-2"
            disabled={isPending}
            onClick={() => run(() => markTableCleared(table.id))}
          >
            {isPending ? "Enregistrement…" : "Table débarrassée"}
          </Button>
        ) : null}
        {scan && !table.assigneeName ? (
          <Button
            size="sm"
            className="mt-2"
            disabled={isPending}
            onClick={() => run(() => claimScannedTable(table.id))}
          >
            {isPending ? "Enregistrement…" : "C’est ma table"}
          </Button>
        ) : null}
        {scan && table.mine && table.sessionId ? (
          <Button
            size="sm"
            variant={scan.level === "urgent" ? "destructive" : "outline"}
            className="mt-2"
            disabled={isPending}
            onClick={() => run(() => markTableGreeted(table.sessionId!))}
          >
            {isPending ? "Enregistrement…" : "Table accueillie"}
          </Button>
        ) : null}
        {canOrder ? (
          <Button
            size="sm"
            variant="outline"
            className="mt-1 gap-1"
            disabled={isPending}
            onClick={onOrder}
          >
            <UtensilsCrossed className="size-3" />
            Commander
          </Button>
        ) : null}
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  );
}

function RequestSection({
  title,
  empty,
  requests,
  staffId,
  colleagues,
  emphasize = false,
}: {
  title: string;
  empty: string;
  requests: FloorRequest[];
  staffId: string;
  colleagues: WaiterColleague[];
  emphasize?: boolean;
}) {
  if (emphasize && requests.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-medium">
        {title}
        {requests.length > 0 ? ` (${requests.length})` : ""}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {requests.map((request) => (
          <RequestCard key={request.id} request={request} staffId={staffId} colleagues={colleagues} />
        ))}
      </div>
      {requests.length === 0 ? <p className="text-sm text-muted-foreground">{empty}</p> : null}
    </section>
  );
}

function RequestCard({
  request,
  staffId,
  colleagues,
}: {
  request: FloorRequest;
  staffId: string;
  colleagues: WaiterColleague[];
}) {
  const [target, setTarget] = useState(colleagues[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const mine = request.assigned_staff_id === staffId;
  const heldByOther = Boolean(request.assigned_staff_id && !mine);
  const late = isRequestLate(request);
  const detail = requestDetail(request.note);

  function run(action: () => Promise<{ error: string | null }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.error) setError(result.error);
    });
  }

  return (
    <Card className={late ? "border-destructive" : undefined}>
      <CardContent className="flex flex-col gap-3 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-medium">{requestTitle(request.type, request.note)}</p>
            <p className="text-sm text-muted-foreground">
              {tableLine(request.tableLabel)}
              {request.tableWaiterName ? ` · serveur attitré : ${request.tableWaiterName}` : ""}
            </p>
            {detail ? <p className="mt-1 text-sm">{detail}</p> : null}
            <p className="mt-1 text-xs text-muted-foreground">
              {requestAge(request.created_at)}
              {request.assigneeName ? ` · ${request.assigneeName}` : ""}
              {late ? " · En retard" : ""}
            </p>
          </div>
        </div>

        {heldByOther ? null : (
          <div className="flex flex-wrap gap-2">
            {request.acknowledged_at ? null : (
              <Button size="sm" disabled={isPending} onClick={() => run(() => claimWaiterRequest(request.id))}>
                Prendre en charge
              </Button>
            )}
            <Button
              size="sm"
              variant={request.acknowledged_at ? "default" : "outline"}
              disabled={isPending}
              onClick={() => run(() => resolveWaiterRequest(request.id))}
            >
              Terminer
            </Button>
          </div>
        )}

        {mine && colleagues.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="h-8 rounded-md border bg-background px-2 text-sm"
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              aria-label="Serveur à qui transférer"
            >
              {colleagues.map((colleague) => (
                <option key={colleague.id} value={colleague.id}>
                  {colleague.name}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="outline"
              disabled={isPending || !target}
              onClick={() => run(() => transferWaiterRequest(request.id, target))}
            >
              Transférer
            </Button>
          </div>
        ) : null}

        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  );
}

function ReservationCard({ reservation }: { reservation: WaiterReservation }) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState(reservation.status);

  function update(next: "seated" | "no_show") {
    startTransition(async () => {
      const result = await updateReservationStatusStaff(reservation.id, next);
      if (!result.error) setStatus(next);
    });
  }

  if (status === "seated" || status === "no_show") {
    return (
      <Card>
        <CardContent className="flex items-center gap-3 pt-5">
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="truncate font-medium">{reservation.customer_name}</p>
            <p className="text-xs text-muted-foreground">
              {formatReservationTime(reservation.reserved_at)} · {reservation.party_size} couvert{reservation.party_size > 1 ? "s" : ""} ·{" "}
              {status === "seated" ? "Installée" : "Absent"}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 pt-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-medium">{reservation.customer_name}</p>
            <p className="text-sm text-muted-foreground">
              {formatReservationTime(reservation.reserved_at)} · {reservation.party_size} couvert{reservation.party_size > 1 ? "s" : ""}
            </p>
            {reservation.customer_phone && (
              <p className="text-xs text-muted-foreground">{reservation.customer_phone}</p>
            )}
            {reservation.notes && (
              <p className="mt-1 text-xs italic text-muted-foreground">{reservation.notes}</p>
            )}
          </div>
          <Badge variant="outline">{RESERVATION_STATUS_LABEL[status] ?? status}</Badge>
        </div>
        <div className="flex gap-2">
          <Button size="sm" disabled={isPending} onClick={() => update("seated")}>
            Installée
          </Button>
          <Button size="sm" variant="outline" disabled={isPending} onClick={() => update("no_show")}>
            Absent
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
