import { describe, expect, test } from "bun:test";

import { parseAllergenIds } from "@/lib/allergens";

describe("parseAllergenIds", () => {
  test("keeps only known allergen ids", () => {
    const form = new FormData();
    form.append("allergenIds", "1");
    form.append("allergenIds", "7");
    form.append("allergenIds", "99");
    form.append("allergenIds", "abc");
    expect(parseAllergenIds(form)).toEqual([1, 7]);
  });

  test("dedupes and sorts", () => {
    const form = new FormData();
    form.append("allergenIds", "14");
    form.append("allergenIds", "2");
    form.append("allergenIds", "2");
    expect(parseAllergenIds(form)).toEqual([2, 14]);
  });
});
