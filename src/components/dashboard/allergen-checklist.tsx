"use client";

import { ALLERGENS } from "@/lib/allergens";

/** Multi-select for the 14 major allergens (SPECS §4). */
export function AllergenChecklist({
  selectedIds = [],
  idPrefix = "allergen",
}: {
  selectedIds?: number[];
  idPrefix?: string;
}) {
  const selected = new Set(selectedIds);

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium">Allergènes</legend>
      <p className="text-xs text-muted-foreground">
        Cochez les allergènes majeurs présents dans ce plat.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ALLERGENS.map((allergen) => {
          const inputId = `${idPrefix}-${allergen.id}`;
          return (
            <label
              key={allergen.id}
              htmlFor={inputId}
              className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 py-2 text-sm has-checked:border-primary has-checked:bg-primary/5"
            >
              <input
                id={inputId}
                type="checkbox"
                name="allergenIds"
                value={allergen.id}
                defaultChecked={selected.has(allergen.id)}
                className="size-4 shrink-0"
              />
              <span aria-hidden className="shrink-0">
                {allergen.icon}
              </span>
              <span className="min-w-0 truncate">{allergen.name}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
