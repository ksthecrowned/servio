"use client";

import { useState, useTransition } from "react";

import {
  confirmGuestOrder,
  refuseGuestOrder,
  updateAwaitingOrderLines,
} from "@/app/actions/staff-ops";
import { formatCurrency } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Line = {
  id: string;
  item_name: string;
  variant_name: string | null;
  quantity: number;
  unit_price: number;
  special_instructions: string | null;
  addon_selection: { name?: string; price?: number }[] | null;
};

export function AwaitingOrderCard({
  order,
}: {
  order: {
    id: string;
    order_number: number;
    tableLabel: string | null;
    total_amount: number;
    order_items: Line[];
    note?: string | null;
  };
}) {
  const [lines, setLines] = useState(
    order.order_items.map((item) => ({
      id: item.id,
      quantity: item.quantity,
      specialInstructions: item.special_instructions ?? "",
      item_name: item.item_name,
      variant_name: item.variant_name,
      unit_price: item.unit_price,
      addon_selection: item.addon_selection,
    })),
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function lineTotal(line: (typeof lines)[number]) {
    const addons = (line.addon_selection ?? []).reduce(
      (sum, addon) => sum + Number(addon.price ?? 0),
      0,
    );
    return (Number(line.unit_price) + addons) * line.quantity;
  }

  return (
    <Card className="border-brand/40">
      <CardContent className="flex flex-col gap-3 pt-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-medium">
              À confirmer · n° {order.order_number}
              {order.tableLabel ? ` · ${/^table\b/i.test(order.tableLabel) ? order.tableLabel : `Table ${order.tableLabel}`}` : ""}
            </p>
            {order.note ? <p className="text-xs text-muted-foreground">{order.note}</p> : null}
          </div>
          <p className="text-sm font-semibold">{formatCurrency(order.total_amount)}</p>
        </div>

        <div className="flex flex-col gap-3">
          {lines.map((line) => (
            <div key={line.id} className="rounded-md border bg-muted/20 px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">
                  {line.item_name}
                  {line.variant_name ? ` · ${line.variant_name}` : ""}
                </p>
                <p className="text-xs text-muted-foreground">{formatCurrency(lineTotal(line))}</p>
              </div>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                  Qté
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    className="h-8 w-20"
                    value={line.quantity}
                    disabled={isPending}
                    onChange={(event) => {
                      const quantity = Number(event.target.value);
                      setLines((prev) =>
                        prev.map((row) =>
                          row.id === line.id ? { ...row, quantity } : row,
                        ),
                      );
                    }}
                  />
                </label>
                <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs text-muted-foreground">
                  Note
                  <Input
                    className="h-8"
                    value={line.specialInstructions}
                    disabled={isPending}
                    placeholder="Sans piment…"
                    onChange={(event) => {
                      const specialInstructions = event.target.value;
                      setLines((prev) =>
                        prev.map((row) =>
                          row.id === line.id ? { ...row, specialInstructions } : row,
                        ),
                      );
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const saved = await updateAwaitingOrderLines(
                  order.id,
                  lines.map((line) => ({
                    id: line.id,
                    quantity: line.quantity,
                    specialInstructions: line.specialInstructions,
                  })),
                );
                if (saved.error) {
                  setError(saved.error);
                  return;
                }
                const confirmed = await confirmGuestOrder(order.id);
                setError(confirmed.error);
              })
            }
          >
            Confirmer → cuisine
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const saved = await updateAwaitingOrderLines(
                  order.id,
                  lines.map((line) => ({
                    id: line.id,
                    quantity: line.quantity,
                    specialInstructions: line.specialInstructions,
                  })),
                );
                setError(saved.error);
              })
            }
          >
            Enregistrer
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                setError(null);
                const result = await refuseGuestOrder(order.id);
                setError(result.error);
              })
            }
          >
            Refuser
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
