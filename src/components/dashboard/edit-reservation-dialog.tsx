"use client";

import { useActionState, useEffect, useMemo, useState } from "react";

import { updateReservation, type ReservationFormState } from "@/app/actions/reservations";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const INITIAL: ReservationFormState = { status: "idle" };

function toLocalInput(iso: string) {
  const date = new Date(iso);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export function EditReservationDialog({
  reservation,
  branches,
  tables,
}: {
  reservation: {
    id: string;
    customer_name: string;
    customer_phone: string | null;
    party_size: number;
    reserved_at: string;
    notes: string | null;
    branch_id: string;
    table_id: string | null;
  };
  branches: { id: string; name: string }[];
  tables: { id: string; label: string; branch_id: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [branchId, setBranchId] = useState(reservation.branch_id);
  const [state, formAction, pending] = useActionState(
    updateReservation.bind(null, reservation.id),
    INITIAL,
  );

  const tablesForBranch = useMemo(
    () => tables.filter((table) => table.branch_id === branchId),
    [tables, branchId],
  );

  useEffect(() => {
    if (state.status === "success") setOpen(false);
  }, [state.status]);

  useEffect(() => {
    if (open) setBranchId(reservation.branch_id);
  }, [open, reservation.branch_id]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          Modifier
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Modifier la réservation</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`edit-name-${reservation.id}`}>Nom</Label>
              <Input
                id={`edit-name-${reservation.id}`}
                name="customer_name"
                defaultValue={reservation.customer_name}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`edit-phone-${reservation.id}`}>Téléphone</Label>
              <Input
                id={`edit-phone-${reservation.id}`}
                name="customer_phone"
                type="tel"
                defaultValue={reservation.customer_phone ?? ""}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`edit-at-${reservation.id}`}>Date et heure</Label>
              <Input
                id={`edit-at-${reservation.id}`}
                name="reserved_at"
                type="datetime-local"
                defaultValue={toLocalInput(reservation.reserved_at)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`edit-size-${reservation.id}`}>Couverts</Label>
              <Input
                id={`edit-size-${reservation.id}`}
                name="party_size"
                type="number"
                min={1}
                defaultValue={reservation.party_size}
                required
              />
            </div>
          </div>

          {branches.length > 1 ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`edit-branch-${reservation.id}`}>Succursale</Label>
              <select
                id={`edit-branch-${reservation.id}`}
                name="branch_id"
                value={branchId}
                onChange={(event) => setBranchId(event.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <input type="hidden" name="branch_id" value={branches[0]?.id ?? reservation.branch_id} />
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`edit-table-${reservation.id}`}>Table (optionnel)</Label>
            <select
              id={`edit-table-${reservation.id}`}
              name="table_id"
              defaultValue={reservation.table_id ?? ""}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Aucune</option>
              {tablesForBranch.map((table) => (
                <option key={table.id} value={table.id}>
                  {table.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`edit-notes-${reservation.id}`}>Notes</Label>
            <Textarea
              id={`edit-notes-${reservation.id}`}
              name="notes"
              defaultValue={reservation.notes ?? ""}
              rows={2}
            />
          </div>

          {state.status === "error" ? (
            <p className="text-sm text-destructive">{state.message}</p>
          ) : null}

          <Button type="submit" disabled={pending}>
            {pending ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
