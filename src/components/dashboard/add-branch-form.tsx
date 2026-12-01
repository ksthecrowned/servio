"use client";

import { useActionState } from "react";

import { addBranch } from "@/app/actions/branches";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AddBranchForm() {
  const [state, formAction, isPending] = useActionState(addBranch, { error: null });
  const values = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex min-w-[12rem] flex-1 flex-col gap-1.5">
        <Label htmlFor="branch-name">Nom</Label>
        <Input
          id="branch-name"
          name="name"
          required
          placeholder="Centre-ville"
          defaultValue={values?.name ?? ""}
        />
      </div>
      <div className="flex min-w-[12rem] flex-1 flex-col gap-1.5">
        <Label htmlFor="branch-address">Adresse (optionnel)</Label>
        <Input
          id="branch-address"
          name="address"
          placeholder="Avenue de la Paix"
          defaultValue={values?.address ?? ""}
        />
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? "Création…" : "Ajouter"}
      </Button>
      {state.error ? <p className="w-full text-sm text-destructive">{state.error}</p> : null}
    </form>
  );
}
