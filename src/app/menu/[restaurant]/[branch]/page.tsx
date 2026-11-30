import { ScanScreen } from "@/components/menu/scan-screen";
import { createClient } from "@/lib/supabase/server";

export default async function BranchMenuPage(props: PageProps<"/menu/[restaurant]/[branch]">) {
  const { restaurant: restaurantSlug, branch: branchSlug } = await props.params;
  const supabase = await createClient();

  const { data: restaurant } = await supabase
    .from("restaurants")
    .select("id, name, logo_url")
    .eq("slug", restaurantSlug)
    .eq("status", "active")
    .maybeSingle();

  const { data: branch } = restaurant
    ? await supabase
        .from("branches")
        .select("id")
        .eq("restaurant_id", restaurant.id)
        .eq("slug", branchSlug)
        .eq("is_active", true)
        .maybeSingle()
    : { data: null };

  if (!restaurant || !branch) return <ScanScreen state="not-found" />;

  return <ScanScreen state="nominal" restaurant={restaurant} />;
}
