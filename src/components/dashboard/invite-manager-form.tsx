"use client";

import { useActionState } from "react";

import { inviteManager } from "@/app/actions/team";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function InviteManagerForm() {
  const [state, formAction, isPending] = useActionState(inviteManager, {
    error: null,
    success: null,
  });

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="managerFullName">Nom</Label>
        <Input
          id="managerFullName"
          name="fullName"
          autoComplete="name"
          defaultValue={state.values?.fullName}
          placeholder="Jean Mabiala"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="managerEmail">E-mail</Label>
        <Input
          id="managerEmail"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.values?.email}
          placeholder="gerant@restaurant.cg"
        />
      </div>
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state.success ? <p className="text-sm text-brand">{state.success}</p> : null}
      <Button type="submit" disabled={isPending} className="w-fit">
        {isPending ? "Envoi…" : "Inviter le gérant"}
      </Button>
    </form>
  );
}
