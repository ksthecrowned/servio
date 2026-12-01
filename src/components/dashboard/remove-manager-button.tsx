"use client";

import { useState, useTransition } from "react";

import { removeManager } from "@/app/actions/team";
import { Button } from "@/components/ui/button";

export function RemoveManagerButton({ memberId }: { memberId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={isPending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await removeManager(memberId);
            setError(result.error);
          })
        }
      >
        Retirer
      </Button>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
