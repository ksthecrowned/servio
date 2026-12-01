"use client";

import { useTransition } from "react";

import { updateReservationStatus } from "@/app/actions/reservations";
import { Button } from "@/components/ui/button";

export function ReservationStatusButton({ reservationId }: { reservationId: string }) {
  const [isPending, startTransition] = useTransition();

  function update(status: "seated" | "cancelled" | "no_show") {
    startTransition(async () => {
      await updateReservationStatus(reservationId, status);
    });
  }

  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <Button
        size="sm"
        disabled={isPending}
        onClick={() => update("seated")}
      >
        Installée
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={isPending}
        onClick={() => update("no_show")}
      >
        Absent
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={isPending}
        onClick={() => update("cancelled")}
      >
        Annuler
      </Button>
    </div>
  );
}
