"use client";

import { useState, useTransition } from "react";

import { toggleMenuItemAvailability } from "@/app/actions/menu";
import { Button } from "@/components/ui/button";

export function MenuAvailabilityToggle({
  itemId,
  isAvailable,
  itemName,
}: {
  itemId: string;
  isAvailable: boolean;
  itemName: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant={isAvailable ? "outline" : "brand"}
        size="sm"
        disabled={isPending}
        aria-pressed={isAvailable}
        aria-label={
          isAvailable
            ? `Masquer ${itemName} du menu`
            : `Remettre ${itemName} au menu`
        }
        onClick={() =>
          startTransition(async () => {
            const result = await toggleMenuItemAvailability(itemId, !isAvailable);
            setError(result.error);
          })
        }
      >
        {isPending ? "…" : isAvailable ? "Disponible" : "Indisponible"}
      </Button>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
