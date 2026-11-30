import { describe, expect, test } from "bun:test";

import {
  averageRating,
  bellCount,
  featuredDishes,
  opensSheetOnQuickAdd,
} from "@/lib/guest-ui";

type TestDish = { id: string; is_available: boolean; is_bestseller: boolean; menu_variants: { id: string }[] };
const dish = (over: Partial<TestDish> = {}): TestDish => ({
  id: "d",
  is_available: true,
  is_bestseller: false,
  menu_variants: [],
  ...over,
});

describe("opensSheetOnQuickAdd", () => {
  test("adds directly when the dish has no size to choose", () => {
    expect(opensSheetOnQuickAdd(dish())).toBe(false);
  });
  test("opens the sheet when a size must be chosen", () => {
    expect(opensSheetOnQuickAdd(dish({ menu_variants: [{ id: "v" }] }))).toBe(true);
  });
});

describe("featuredDishes", () => {
  test("needs at least two available bestsellers", () => {
    expect(featuredDishes([dish({ is_bestseller: true })])).toEqual([]);
    expect(
      featuredDishes([dish({ is_bestseller: true }), dish({ is_bestseller: true, is_available: false })]),
    ).toEqual([]);
  });
  test("keeps available bestsellers only", () => {
    const a = dish({ id: "a", is_bestseller: true });
    const b = dish({ id: "b", is_bestseller: true });
    expect(featuredDishes([a, dish({ id: "c" }), b]).map((d) => d.id)).toEqual(["a", "b"]);
  });
});

describe("bellCount", () => {
  test("counts open requests and orders in progress", () => {
    expect(
      bellCount(
        [{ resolved_at: null }, { resolved_at: "x" }],
        [{ status: "pending" }, { status: "served" }, { status: "ready" }, { status: "cancelled" }],
      ),
    ).toBe(3);
  });
});

describe("averageRating", () => {
  test("averages every given score, one decimal", () => {
    expect(
      averageRating([
        { food_rating: 5, service_rating: 4, experience_rating: null },
        { food_rating: 5, service_rating: null, experience_rating: null },
      ]),
    ).toBe(4.7);
  });
  test("null when nobody rated", () => {
    expect(averageRating([])).toBeNull();
  });
});
