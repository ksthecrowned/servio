"use server";

import { revalidatePath } from "next/cache";

import { formValues, type FormValues } from "@/lib/form-values";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { slugify } from "@/lib/slug";
import { userFacingError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

const FIELDS = ["name", "address"] as const;

export type BranchActionState = {
  error: string | null;
  savedAt?: number;
  values?: FormValues<(typeof FIELDS)[number]>;
};

function revalidateBranchPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/tables");
  revalidatePath("/dashboard/staff");
  revalidatePath("/dashboard/menu");
  revalidatePath("/dashboard/qr");
  revalidatePath("/dashboard/reservations");
  revalidatePath("/dashboard/branding");
}

async function uniqueBranchSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  restaurantId: string,
  name: string,
  excludeId?: string,
) {
  const base = slugify(name) || "succursale";
  let candidate = base;
  let n = 2;

  for (;;) {
    const { data } = await supabase
      .from("branches")
      .select("id")
      .eq("restaurant_id", restaurantId)
      .eq("slug", candidate)
      .maybeSingle();

    if (!data || (excludeId && data.id === excludeId)) return candidate;
    candidate = `${base}-${n}`;
    n += 1;
  }
}

export async function addBranch(
  _prevState: BranchActionState,
  formData: FormData,
): Promise<BranchActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim() || null;
  const values = formValues(formData, FIELDS);

  if (!name) return { error: "Indiquez le nom de la succursale.", values };

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();
  const slug = await uniqueBranchSlug(supabase, restaurant.restaurantId, name);

  const { error } = await supabase.from("branches").insert({
    restaurant_id: restaurant.restaurantId,
    name,
    slug,
    address,
    is_active: true,
  });

  if (error) {
    return { error: userFacingError(error, "Impossible de créer la succursale."), values };
  }

  revalidateBranchPaths();
  return { error: null, savedAt: Date.now() };
}

export async function renameBranch(
  branchId: string,
  _prevState: BranchActionState,
  formData: FormData,
): Promise<BranchActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim() || null;
  const values = formValues(formData, FIELDS);

  if (!name) return { error: "Indiquez le nom de la succursale.", values };

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { data: owned } = await supabase
    .from("branches")
    .select("id")
    .eq("id", branchId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!owned) return { error: "Succursale introuvable.", values };

  const { error } = await supabase
    .from("branches")
    .update({ name, address })
    .eq("id", branchId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) {
    return { error: userFacingError(error, "Impossible de mettre à jour la succursale."), values };
  }

  revalidateBranchPaths();
  return { error: null, savedAt: Date.now() };
}

export async function setBranchActive(
  branchId: string,
  isActive: boolean,
): Promise<{ error: string | null }> {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  if (!isActive) {
    const { count } = await supabase
      .from("branches")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", restaurant.restaurantId)
      .eq("is_active", true)
      .neq("id", branchId);

    if ((count ?? 0) === 0) {
      return { error: "Gardez au moins une succursale active." };
    }
  }

  const { error } = await supabase
    .from("branches")
    .update({ is_active: isActive })
    .eq("id", branchId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) {
    return { error: userFacingError(error, "Impossible de mettre à jour la succursale.") };
  }

  revalidateBranchPaths();
  return { error: null };
}
