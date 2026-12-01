"use client";

import { Button } from "@/components/ui/button";

export function AnalyticsExportButton({
  filename,
  rows,
}: {
  filename: string;
  rows: string[][];
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => {
        const csv = rows
          .map((row) =>
            row
              .map((cell) => {
                const value = String(cell ?? "");
                return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
              })
              .join(","),
          )
          .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = filename;
        anchor.click();
        URL.revokeObjectURL(url);
      }}
    >
      Exporter CSV
    </Button>
  );
}
