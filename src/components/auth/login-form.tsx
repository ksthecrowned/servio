"use client";

import Link from "next/link";
import { useActionState } from "react";

import { signInOwner } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm({
  linkError,
  notice,
}: {
  linkError?: boolean;
  notice?: string | null;
}) {
  const [state, formAction, isPending] = useActionState(signInOwner, { error: null });

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Connexion à Servio</CardTitle>
        <CardDescription>Gérez votre restaurant depuis un seul tableau de bord.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-4">
          {linkError ? (
            <p className="text-sm text-destructive">
              Ce lien est invalide ou a expiré. Connectez-vous, ou demandez un nouveau lien.
            </p>
          ) : null}
          {notice ? <p className="text-sm text-brand">{notice}</p> : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue={state.values?.email}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Mot de passe</Label>
              <Link
                href="/forgot-password"
                className="text-sm text-muted-foreground underline underline-offset-4"
              >
                Mot de passe oublié ?
              </Link>
            </div>
            <Input id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
          <Button type="submit" disabled={isPending}>
            {isPending ? "Connexion…" : "Se connecter"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Nouveau sur Servio ?{" "}
            <Link href="/signup" className="text-foreground underline underline-offset-4">
              Créer un compte
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
