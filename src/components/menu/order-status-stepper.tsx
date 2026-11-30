import { cn } from "@/lib/utils";

/** Three guest-facing steps (§8): pending+accepted → preparing → ready/served. */
const STEPS = [
  { id: "waiting", label: "En attente", statuses: ["pending", "accepted"] },
  { id: "preparing", label: "En prépa.", statuses: ["preparing"] },
  { id: "ready", label: "Prête", statuses: ["ready", "served", "completed"] },
] as const;

function stepIndex(status: string) {
  const index = STEPS.findIndex((step) => (step.statuses as readonly string[]).includes(status));
  return index;
}

export function OrderStatusStepper({ status }: { status: string }) {
  if (status === "cancelled") {
    return <p className="text-sm font-medium text-destructive">Cette commande a été annulée.</p>;
  }

  const current = stepIndex(status);
  const effective = current < 0 ? 0 : current;

  return (
    <ol className="flex items-start justify-between gap-1 px-1">
      {STEPS.map((step, i) => {
        const done = i < effective;
        const active = i === effective;
        return (
          <li key={step.id} className="relative flex flex-1 flex-col items-center gap-1.5 text-center">
            {i < STEPS.length - 1 ? (
              <span
                className={cn(
                  "absolute top-2 left-[calc(50%+10px)] right-[calc(-50%+10px)] h-0.5",
                  done || active ? "bg-primary" : "bg-border",
                )}
                aria-hidden
              />
            ) : null}
            <span
              className={cn(
                "relative z-[1] grid size-4 place-items-center rounded-full border-2 transition-transform",
                done && "border-primary bg-primary",
                active && "scale-110 border-primary bg-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_22%,transparent)]",
                !done && !active && "border-border bg-background",
              )}
            >
              {(done || active) && <span className="size-1.5 rounded-full bg-primary-foreground" />}
            </span>
            <span className={cn("text-[11px] font-semibold", active ? "text-foreground" : "text-muted-foreground")}>
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
