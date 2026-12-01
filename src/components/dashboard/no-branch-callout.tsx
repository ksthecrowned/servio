import Link from "next/link";

import { Button } from "@/components/ui/button";

export function NoBranchCallout({
  description = "Créez une succursale pour ajouter des tables, du personnel et des QR codes.",
}: {
  description?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 px-4 py-4">
      <p className="text-sm font-medium">Aucune succursale</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <Button asChild size="sm" className="mt-3">
        <Link href="/dashboard/settings#branches">Créer une succursale</Link>
      </Button>
    </div>
  );
}
