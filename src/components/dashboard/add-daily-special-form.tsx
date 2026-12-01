"use client";

import { useActionState, useState } from "react";

import { addDailySpecial } from "@/app/actions/daily-specials";
import { Button } from "@/components/ui/button";
import { ImageUpload } from "@/components/ui/image-upload";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AddDailySpecialForm({
  branches,
  restaurantId,
}: {
  branches: { id: string; name: string }[];
  restaurantId: string;
}) {
  const [state, formAction, isPending] = useActionState(addDailySpecial, { error: null });
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState(state.savedAt);

  if (state.savedAt !== lastSavedAt) {
    setLastSavedAt(state.savedAt);
    setImageUrl(null);
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="imageUrl" value={imageUrl ?? ""} />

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
        <Label>Photo</Label>
        <ImageUpload
          bucket="menu-images"
          restaurantId={restaurantId}
          value={imageUrl}
          onChange={setImageUrl}
          prefix="special"
          label="Ajouter une photo"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="specialName">Nom du plat</Label>
          <Input
            id="specialName"
            name="name"
            placeholder="Ndolé spécial"
            required
            defaultValue={state.values?.name}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="specialPrice">Prix (FCFA)</Label>
          <Input
            id="specialPrice"
            name="price"
            type="number"
            min="0"
            step="1"
            placeholder="3500"
            required
            defaultValue={state.values?.price}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="specialDescription">Description courte</Label>
        <Input
          id="specialDescription"
          name="description"
          placeholder="Disponible ce soir seulement"
          defaultValue={state.values?.description}
        />
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? "Ajout…" : "Ajouter le plat du jour"}
      </Button>

      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
    </form>
  );
}
