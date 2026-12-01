"use client";

import { Layers, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import {
  addMenuAddon,
  addMenuVariant,
  deleteMenuAddon,
  deleteMenuVariant,
} from "@/app/actions/menu";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCurrency } from "@/lib/currency";

type Variant = { id: string; name: string; price: number; is_default: boolean };
type Addon = { id: string; name: string; price: number };

export function ItemModifiersDialog({
  itemId,
  itemName,
  variants,
  addons,
}: {
  itemId: string;
  itemName: string;
  variants: Variant[];
  addons: Addon[];
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<{ error: string | null }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      setError(result.error);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <Layers className="size-3.5" />
          Tailles / extras
          {variants.length + addons.length > 0 ? (
            <span className="text-muted-foreground">({variants.length + addons.length})</span>
          ) : null}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Options — {itemName}</DialogTitle>
          <DialogDescription>
            Tailles (variantes) et suppléments proposés au client sur la fiche plat.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold">Tailles</h3>
            {variants.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune taille — le prix de base s’applique.</p>
            ) : (
              <ul className="space-y-2">
                {variants.map((variant) => (
                  <li key={variant.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                    <span>
                      {variant.name}
                      {variant.is_default ? (
                        <span className="ml-2 text-xs text-muted-foreground">par défaut</span>
                      ) : null}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="font-medium tabular-nums">{formatCurrency(variant.price)}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive"
                        disabled={isPending}
                        aria-label={`Supprimer ${variant.name}`}
                        onClick={() => run(() => deleteMenuVariant(variant.id, itemId))}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <form
              className="grid gap-2 sm:grid-cols-[1fr_6rem_auto_auto] sm:items-end"
              action={(formData) => run(() => addMenuVariant(itemId, formData))}
            >
              <div className="flex flex-col gap-1">
                <Label htmlFor={`v-name-${itemId}`}>Nom</Label>
                <Input id={`v-name-${itemId}`} name="name" placeholder="Grande" required />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor={`v-price-${itemId}`}>Prix</Label>
                <Input id={`v-price-${itemId}`} name="price" type="number" min={0} step={1} required />
              </div>
              <label className="flex h-9 items-center gap-2 text-sm">
                <input type="checkbox" name="isDefault" className="size-4" />
                Défaut
              </label>
              <Button type="submit" size="sm" disabled={isPending}>
                Ajouter
              </Button>
            </form>
          </section>

          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold">Suppléments</h3>
            {addons.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun supplément.</p>
            ) : (
              <ul className="space-y-2">
                {addons.map((addon) => (
                  <li key={addon.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                    <span>{addon.name}</span>
                    <span className="flex items-center gap-2">
                      <span className="font-medium tabular-nums">+ {formatCurrency(addon.price)}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive"
                        disabled={isPending}
                        aria-label={`Supprimer ${addon.name}`}
                        onClick={() => run(() => deleteMenuAddon(addon.id, itemId))}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <form
              className="grid gap-2 sm:grid-cols-[1fr_6rem_auto] sm:items-end"
              action={(formData) => run(() => addMenuAddon(itemId, formData))}
            >
              <div className="flex flex-col gap-1">
                <Label htmlFor={`a-name-${itemId}`}>Nom</Label>
                <Input id={`a-name-${itemId}`} name="name" placeholder="Sauce extra" required />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor={`a-price-${itemId}`}>Prix</Label>
                <Input id={`a-price-${itemId}`} name="price" type="number" min={0} step={1} required />
              </div>
              <Button type="submit" size="sm" disabled={isPending}>
                Ajouter
              </Button>
            </form>
          </section>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
