"use server";

import { revalidatePath } from "next/cache";

import { requireCurrentRestaurant } from "@/lib/restaurant";
import { userFacingError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

export type BriefingState = {
  error: string | null;
  savedAt?: number;
};

export async function sendBriefing(
  _prevState: BriefingState,
  formData: FormData,
): Promise<BriefingState> {
  const content = String(formData.get("content") ?? "").trim();
  const branchId = String(formData.get("branchId") ?? "");

  if (!content) return { error: "Le message ne peut pas être vide." };
  if (content.length > 300) return { error: "Le message est trop long (300 caractères max)." };
  if (!branchId) return { error: "La branche est obligatoire." };

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: branch } = await supabase
    .from("branches")
    .select("id")
    .eq("id", branchId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!branch) return { error: "Branche introuvable." };

  const { error } = await supabase.from("service_briefings").insert({
    restaurant_id: restaurant.restaurantId,
    branch_id: branchId,
    content,
    sent_by: user?.id ?? null,
  });

  if (error) return { error: userFacingError(error, "Une erreur est survenue. Réessayez.") };

  revalidatePath("/dashboard");
  return { error: null, savedAt: Date.now() };
}
