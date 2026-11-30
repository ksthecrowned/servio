/** The 14 major allergens (EU + common usage) — SPECS §4. */
export type Allergen = {
  id: number;
  name: string;
  icon: string;
};

export const ALLERGENS: readonly Allergen[] = [
  { id: 1, name: "Gluten", icon: "🌾" },
  { id: 2, name: "Crustacés", icon: "🦐" },
  { id: 3, name: "Œufs", icon: "🥚" },
  { id: 4, name: "Poisson", icon: "🐟" },
  { id: 5, name: "Arachides", icon: "🥜" },
  { id: 6, name: "Soja", icon: "🫘" },
  { id: 7, name: "Lait", icon: "🥛" },
  { id: 8, name: "Fruits à coque", icon: "🌰" },
  { id: 9, name: "Céleri", icon: "🥬" },
  { id: 10, name: "Moutarde", icon: "🟡" },
  { id: 11, name: "Graines de sésame", icon: "⚪" },
  { id: 12, name: "Anhydride sulfureux", icon: "🍷" },
  { id: 13, name: "Lupin", icon: "🌸" },
  { id: 14, name: "Mollusques", icon: "🦑" },
] as const;

const BY_ID = new Map(ALLERGENS.map((a) => [a.id, a]));

export function allergenById(id: number): Allergen | undefined {
  return BY_ID.get(id);
}

/** Parse checkbox values from a FormData field named `allergenIds`. */
export function parseAllergenIds(formData: FormData): number[] {
  const raw = formData.getAll("allergenIds");
  const ids = new Set<number>();
  for (const value of raw) {
    const id = Number(value);
    if (Number.isInteger(id) && BY_ID.has(id)) ids.add(id);
  }
  return [...ids].sort((a, b) => a - b);
}
