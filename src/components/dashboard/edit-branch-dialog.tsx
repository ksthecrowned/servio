"use client";

import { useActionState, useEffect, useState } from "react";

import { renameBranch } from "@/app/actions/branches";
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

export function EditBranchDialog({
  branch,
}: {
  branch: { id: string; name: string; address: string | null };
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(renameBranch.bind(null, branch.id), {
    error: null,
  });

  useEffect(() => {
    if (state.savedAt) setOpen(false);
  }, [state.savedAt]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          Modifier
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Modifier la succursale</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`branch-edit-name-${branch.id}`}>Nom</Label>
            <Input
              id={`branch-edit-name-${branch.id}`}
              name="name"
              required
              defaultValue={state.values?.name ?? branch.name}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`branch-edit-address-${branch.id}`}>Adresse</Label>
            <Input
              id={`branch-edit-address-${branch.id}`}
              name="address"
              defaultValue={state.values?.address ?? branch.address ?? ""}
            />
          </div>
          {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
