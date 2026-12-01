"use client";

import { useState } from "react";

import { resetStaffPin } from "@/app/actions/staff";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function StaffResetPinDialog({
  staffId,
  staffName,
}: {
  staffId: string;
  staffName: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newPin, setNewPin] = useState<string | null>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (!next) {
          setError(null);
          setNewPin(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          Reset PIN
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!pending}>
        {newPin ? (
          <>
            <DialogHeader>
              <DialogTitle>Nouveau PIN pour {staffName}</DialogTitle>
              <DialogDescription>
                Notez ce code maintenant. Il ne sera plus affiché ensuite.
              </DialogDescription>
            </DialogHeader>
            <p className="rounded-md border bg-muted/40 px-4 py-3 text-center font-mono text-2xl tracking-[0.35em]">
              {newPin}
            </p>
            <DialogFooter>
              <Button type="button" onClick={() => setOpen(false)}>
                Fermer
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={async (event) => {
              event.preventDefault();
              const formData = new FormData(event.currentTarget);
              const pin = String(formData.get("pin") ?? "");
              setPending(true);
              setError(null);
              const result = await resetStaffPin(staffId, formData);
              setPending(false);
              if (result.error) {
                setError(result.error);
                return;
              }
              setNewPin(pin);
            }}
          >
            <DialogHeader>
              <DialogTitle>Réinitialiser le PIN</DialogTitle>
              <DialogDescription>
                Choisissez un nouveau code à 4 chiffres pour {staffName}. L’ancien PIN ne
                fonctionnera plus.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`pin-${staffId}`}>Nouveau PIN</Label>
              <Input
                id={`pin-${staffId}`}
                name="pin"
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                required
                placeholder="••••"
                autoComplete="off"
              />
            </div>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => setOpen(false)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Enregistrement…" : "Enregistrer"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
