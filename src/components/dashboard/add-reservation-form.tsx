"use client";

import { useActionState, useMemo, useState } from "react";

import { createReservation, type ReservationFormState } from "@/app/actions/reservations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const INITIAL: ReservationFormState = { status: "idle" };

export function AddReservationForm({
  branches,
  tables,
}: {
  branches: { id: string; name: string }[];
  tables: { id: string; label: string; branch_id: string }[];
}) {
  const [state, action, pending] = useActionState(createReservation, INITIAL);
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "");

  const tablesForBranch = useMemo(
    () => tables.filter((table) => table.branch_id === branchId),
    [tables, branchId],
  );

  if (state.status === "success") {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-green-600">Réservation créée avec succès.</p>
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => window.location.reload()}>
          Créer une autre
        </Button>
      </div>
    );
  }

  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  const defaultDatetime = now.toISOString().slice(0, 16);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="customer_name">Nom du client</Label>
          <Input id="customer_name" name="customer_name" placeholder="Jean Dupont" required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="customer_phone">Téléphone</Label>
          <Input id="customer_phone" name="customer_phone" type="tel" placeholder="+242 06 …" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reserved_at">Date et heure</Label>
          <Input
            id="reserved_at"
            name="reserved_at"
            type="datetime-local"
            defaultValue={defaultDatetime}
            required
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="party_size">Couverts</Label>
          <Input
            id="party_size"
            name="party_size"
            type="number"
            min={1}
            defaultValue={2}
            required
          />
        </div>
      </div>

      {branches.length > 1 ? (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="branch_id">Succursale</Label>
          <select
            id="branch_id"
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
        <input type="hidden" name="branch_id" value={branches[0]?.id ?? ""} />
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="table_id">
          Table <span className="text-muted-foreground">(optionnel)</span>
        </Label>
        <select
          id="table_id"
          name="table_id"
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          defaultValue=""
        >
          <option value="">Sans table précise</option>
          {tablesForBranch.map((table) => (
            <option key={table.id} value={table.id}>
              {table.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="notes">
          Notes <span className="text-muted-foreground">(optionnel)</span>
        </Label>
        <Textarea
          id="notes"
          name="notes"
          placeholder="Allergie, occasion spéciale, préférence de table…"
          rows={2}
        />
      </div>

      {state.status === "error" && (
        <p className="text-sm text-destructive">{state.message}</p>
      )}

      <Button type="submit" disabled={pending} className="self-start">
        {pending ? "Enregistrement…" : "Créer la réservation"}
      </Button>
    </form>
  );
}
