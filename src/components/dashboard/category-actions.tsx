"use client";

import { useActionState, useEffect, useState } from "react";

import { deleteMenuCategory, renameMenuCategory } from "@/app/actions/menu";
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

export function CategoryActions({
  categoryId,
  categoryName,
  itemCount,
}: {
  categoryId: string;
  categoryName: string;
  itemCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(renameMenuCategory.bind(null, categoryId), {
    error: null,
  });

  useEffect(() => {
    if (state.savedAt) setOpen(false);
  }, [state.savedAt]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button type="button" size="sm" variant="outline">
            Renommer
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renommer la catégorie</DialogTitle>
          </DialogHeader>
          <form action={formAction} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`category-name-${categoryId}`}>Nom</Label>
              <Input
                id={`category-name-${categoryId}`}
                name="name"
                required
                defaultValue={state.values?.name ?? categoryName}
              />
            </div>
            {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
            <Button type="submit" disabled={isPending}>
              {isPending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {itemCount === 0 ? (
        <ConfirmActionDialog
          triggerLabel="Supprimer"
          triggerVariant="ghost"
          title={`Supprimer « ${categoryName} » ?`}
          description="Cette catégorie est vide et sera retirée définitivement."
          confirmLabel="Supprimer"
          onConfirm={async () => {
            const result = await deleteMenuCategory(categoryId);
            return result.error;
          }}
        />
      ) : null}
    </div>
  );
}
