"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function ConfirmActionDialog({
  triggerLabel,
  triggerVariant = "outline",
  title,
  description,
  confirmLabel = "Confirmer",
  confirmVariant = "destructive",
  disabled,
  onConfirm,
}: {
  triggerLabel: string;
  triggerVariant?: "outline" | "ghost" | "destructive" | "default" | "brand" | "secondary";
  title: string;
  description: string;
  confirmLabel?: string;
  confirmVariant?: "destructive" | "default" | "brand";
  disabled?: boolean;
  onConfirm: () => Promise<string | null | void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant={triggerVariant} disabled={disabled}>
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!pending}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => setOpen(false)}
          >
            Retour
          </Button>
          <Button
            type="button"
            variant={confirmVariant}
            disabled={pending}
            onClick={async () => {
              setPending(true);
              setError(null);
              try {
                const result = await onConfirm();
                if (typeof result === "string" && result) {
                  setError(result);
                  return;
                }
                setOpen(false);
              } catch {
                setError("Une erreur est survenue. Réessayez.");
              } finally {
                setPending(false);
              }
            }}
          >
            {pending ? "Enregistrement…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
