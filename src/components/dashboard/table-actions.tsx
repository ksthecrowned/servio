"use client";

import { useActionState, useEffect, useState } from "react";

import { deleteTable, renameTable } from "@/app/actions/tables";
import { ConfirmActionDialog } from "@/components/dashboard/confirm-action-dialog";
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

export function TableActions({ tableId, label }: { tableId: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(renameTable.bind(null, tableId), {
    error: null,
  });

  useEffect(() => {
    if (state.savedAt) setOpen(false);
  }, [state.savedAt]);

  return (
    <div className="flex flex-wrap gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button type="button" size="sm" variant="outline">
            Renommer
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renommer la table</DialogTitle>
          </DialogHeader>
          <form action={formAction} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`table-label-${tableId}`}>Nom</Label>
              <Input
                id={`table-label-${tableId}`}
                name="label"
                required
                defaultValue={state.values?.label ?? label}
              />
            </div>
            {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
            <Button type="submit" disabled={isPending}>
              {isPending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        triggerLabel="Supprimer"
        triggerVariant="ghost"
        title={`Supprimer « ${label} » ?`}
        description="La table et son QR disparaîtront. Impossible s’il reste un historique de sessions."
        confirmLabel="Supprimer"
        onConfirm={async () => {
          const result = await deleteTable(tableId);
          return result.error;
        }}
      />
    </div>
  );
}
