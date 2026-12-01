"use client";

import { Check, Circle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  setupChecklistComplete,
  type SetupStep,
} from "@/lib/setup-checklist";

function storageKey(restaurantId: string) {
  return `servio:setup-checklist:dismissed:${restaurantId}`;
}

export function SetupChecklist({
  restaurantId,
  steps,
}: {
  restaurantId: string;
  steps: SetupStep[];
}) {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(storageKey(restaurantId)) === "1");
    } catch {
      setDismissed(false);
    }
  }, [restaurantId]);

  const complete = setupChecklistComplete(steps);
  if (dismissed || complete) return null;

  const doneCount = steps.filter((step) => step.done).length;

  return (
    <Card className="border-brand/30 bg-brand/5">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div>
          <CardTitle className="text-base">Mise en route</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            {doneCount}/{steps.length} étapes · tables, menu et branding suffisent pour ouvrir.
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="shrink-0"
          onClick={() => {
            try {
              localStorage.setItem(storageKey(restaurantId), "1");
            } catch {
              /* ignore */
            }
            setDismissed(true);
          }}
        >
          Masquer
        </Button>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-2">
          {steps.map((step) => (
            <li key={step.id}>
              <Link
                href={step.href}
                className="flex items-center gap-3 rounded-md px-2 py-2 text-sm hover:bg-background/80"
              >
                {step.done ? (
                  <Check className="size-4 shrink-0 text-brand" aria-hidden />
                ) : (
                  <Circle className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <span className={step.done ? "text-muted-foreground line-through" : "font-medium"}>
                  {step.label}
                  {step.optional ? (
                    <span className="ml-1 font-normal text-muted-foreground">(facultatif)</span>
                  ) : null}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
