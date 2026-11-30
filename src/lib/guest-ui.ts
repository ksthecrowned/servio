/**
 * Pure rules behind the guest menu (docs/UI_REDESIGN.md). Kept out of the
 * components so they can be tested without a browser.
 */

/** The quick "+" adds one unit, unless a size must be chosen first (§4). */
export function opensSheetOnQuickAdd(dish: { menu_variants: unknown[] }) {
  return dish.menu_variants.length > 0;
}

/** "Sélection du moment" shows only with at least two available bestsellers (§4). */
export function featuredDishes<T extends { is_bestseller: boolean; is_available: boolean }>(dishes: T[]): T[] {
  const featured = dishes.filter((dish) => dish.is_bestseller && dish.is_available);
  return featured.length >= 2 ? featured : [];
}

const FINISHED = new Set(["served", "completed", "cancelled"]);

export function isOrderInProgress(order: { status: string }) {
  return !FINISHED.has(order.status);
}

/** Badge on the header bell: open service requests + orders in progress. */
export function bellCount(requests: { resolved_at: string | null }[], orders: { status: string }[]) {
  return requests.filter((request) => !request.resolved_at).length + orders.filter(isOrderInProgress).length;
}

type RatingRow = {
  food_rating: number | null;
  service_rating: number | null;
  experience_rating: number | null;
};

/** Mean of every score given, one decimal; null when there is none. */
export function averageRating(rows: RatingRow[]): number | null {
  const scores = rows.flatMap((row) =>
    [row.food_rating, row.service_rating, row.experience_rating].filter((score): score is number => score !== null),
  );
  if (scores.length === 0) return null;
  return Math.round((scores.reduce((sum, score) => sum + score, 0) / scores.length) * 10) / 10;
}
