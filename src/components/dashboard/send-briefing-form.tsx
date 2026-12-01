"use client";

import { useActionState, useEffect, useRef } from "react";

import { sendBriefing } from "@/app/actions/briefings";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

export function SendBriefingForm({
  branches,
}: {
  branches: { id: string; name: string }[];
}) {
  const [state, formAction, isPending] = useActionState(sendBriefing, { error: null });
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state.savedAt && textareaRef.current) {
      textareaRef.current.value = "";
    }
  }, [state.savedAt]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {branches.length === 1 ? (
        <input type="hidden" name="branchId" value={branches[0].id} />
      ) : (
        <div className="flex flex-col gap-1.5">
          <Label>Salle / branche</Label>
          <select
            name="branchId"
            required
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="briefingContent">Message</Label>
        <textarea
          id="briefingContent"
          ref={textareaRef}
          name="content"
          rows={3}
          maxLength={300}
          required
          placeholder="Plus de poulet braisé ce soir. Le plat du jour est le Ndolé spécial."
          className="border-input bg-transparent placeholder:text-muted-foreground rounded-md border px-3 py-2 text-sm outline-none resize-none"
        />
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? "Envoi…" : "Envoyer au staff"}
      </Button>

      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state.savedAt ? (
        <p className="text-sm text-muted-foreground">Briefing envoyé.</p>
      ) : null}
    </form>
  );
}
