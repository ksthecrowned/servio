import { notFound } from "next/navigation";

import { GuestExperience } from "@/components/menu/guest-experience";
import { getDailySpecials, getMenuData, getRestaurantRating, resolveTable } from "@/lib/menu-data";
import { ensureOpenTableSession } from "@/lib/table-session";

export default async function TableMenuPage(
  props: PageProps<"/menu/[restaurant]/[branch]/[table]">,
) {
  const { restaurant: restaurantSlug, branch: branchSlug, table: tableId } = await props.params;
  const data = await getMenuData(restaurantSlug, branchSlug);

  if (!data) notFound();

  const table = await resolveTable(data.branch.id, tableId);

  if (!table) notFound();

  const [sessionResult, rating, dailySpecials] = await Promise.all([
    ensureOpenTableSession(data.branch.id, table.id),
    getRestaurantRating(data.restaurant.id),
    getDailySpecials(data.branch.id),
  ]);

  return (
    <GuestExperience
      restaurant={data.restaurant}
      categories={data.categories}
      dailySpecials={dailySpecials}
      tableLabel={table.label}
      restaurantSlug={data.restaurant.slug}
      branchSlug={data.branch.slug}
      branchId={data.branch.id}
      tableId={table.id}
      sessionId={sessionResult?.sessionId ?? null}
      rating={rating}
    />
  );
}
