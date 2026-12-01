"use client";

import { useState, useTransition } from "react";

import { updateReservationStatus } from "@/app/actions/reservations";
import { ConfirmActionDialog } from "@/components/dashboard/confirm-action-dialog";
import { Button } from "@/components/ui/button";

export function ReservationStatusButton({ reservationId }: { reservationId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function seat() {
    startTransition(async () => {
      const result = await updateReservationStatus(reservationId, "seated");
      setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2 pt-1">
        <Button size="sm" disabled={isPending} onClick={seat}>
          Installée
        </Button>
        <ConfirmActionDialog
          triggerLabel="Absent"
          triggerVariant="outline"
          title="Marquer comme absent ?"
          description="Le client sera noté no-show. Cette action est définitive pour cette réservation."
          confirmLabel="Marquer absent"
          disabled={isPending}
          onConfirm={async () => {
            const result = await updateReservationStatus(reservationId, "no_show");
            return result.error;
          }}
        />
        <ConfirmActionDialog
          triggerLabel="Annuler"
          triggerVariant="ghost"
          title="Annuler la réservation ?"
          description="La réservation sera annulée. Vous pourrez en créer une nouvelle si besoin."
          confirmLabel="Annuler la réservation"
          disabled={isPending}
          onConfirm={async () => {
            const result = await updateReservationStatus(reservationId, "cancelled");
            return result.error;
          }}
        />
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
