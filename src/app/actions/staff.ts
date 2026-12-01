"use server";

import { revalidatePath } from "next/cache";

import { formValues, type FormValues } from "@/lib/form-values";
import { ROLE_LABEL } from "@/lib/labels";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { hashPin, verifyPin } from "@/lib/staff-pin";
import { userFacingError } from "@/lib/supabase/errors";
import { createClient } from "@/lib/supabase/server";

/** Echoed back on error. The PIN is left out on purpose: never send it back. */
const FIELDS = ["name", "role", "branchId"] as const;

export type StaffActionState = {
  error: string | null;
  /** What was typed, sent back on error so the form keeps it. */
  values?: FormValues<(typeof FIELDS)[number]>;
};

/**
 * PIN accounts are for floor roles only.
 *
 * "manager" is deliberately absent even though PRD section 7 lists it on the
 * PIN screen: a manager's job (menu, staff, analytics — section 39) lives in
 * the Supabase-Auth dashboard, which a PIN session cannot reach. Offering it
 * here would create accounts that can be made but never signed into. Managers
 * get a real email/password account instead.
 */
const VALID_ROLES = ["waiter", "kitchen", "cashier"] as const;
type StaffRole = (typeof VALID_ROLES)[number];

function isStaffRole(value: string): value is StaffRole {
  return (VALID_ROLES as readonly string[]).includes(value);
}

export async function addStaff(
  _prevState: StaffActionState,
  formData: FormData,
): Promise<StaffActionState> {
  const branchId = String(formData.get("branchId") ?? "") || null;
  const name = String(formData.get("name") ?? "").trim();
  const role = String(formData.get("role") ?? "");
  const pin = String(formData.get("pin") ?? "");
  const values = formValues(formData, FIELDS);

  if (!name) return { error: "Indiquez le nom.", values };
  if (!isStaffRole(role)) return { error: "Choisissez un rôle valide.", values };

  // Exactly 4 digits: the staff login keypad (PRD section 7's ● ● ● ●) is a
  // fixed 4-dot pad, so a longer PIN would be impossible to type in.
  if (!/^\d{4}$/.test(pin)) {
    return { error: "Le PIN doit comporter exactement 4 chiffres.", values };
  }

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  // Sign-in matches on restaurant + role + PIN, so two people sharing a PIN
  // within the same role would be indistinguishable — whoever the query
  // returned first would get the credit for every order they touch. Reject
  // the collision at creation rather than mis-attributing work later.
  const { data: sameRole } = await supabase
    .from("staff")
    .select("name, pin_hash")
    .eq("restaurant_id", restaurant.restaurantId)
    .eq("role", role)
    .eq("is_active", true);

  const clash = (sameRole ?? []).find((member) => verifyPin(pin, member.pin_hash));
  if (clash) {
    return {
      error: `${clash.name} utilise déjà ce PIN pour le rôle ${ROLE_LABEL[role]}. Choisissez-en un autre.`,
      values,
    };
  }

  const { error } = await supabase.from("staff").insert({
    restaurant_id: restaurant.restaurantId,
    branch_id: branchId,
    name,
    role,
    pin_hash: hashPin(pin),
  });

  if (error) return { error: userFacingError(error, "Une erreur est survenue. Réessayez."), values };

  revalidatePath("/dashboard/staff");
  return { error: null };
}

/**
 * Deactivating a staff member signs them out everywhere at once:
 * requireStaffSession re-checks is_active on every request.
 *
 * Reactivation cannot check for a PIN clash the way addStaff does (only
 * salted hashes are stored), so staffLogin refuses a PIN that matches more
 * than one active account instead of guessing who it is.
 */
export async function setStaffActive(staffId: string, isActive: boolean): Promise<StaffActionState> {
  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { error } = await supabase
    .from("staff")
    .update({ is_active: isActive })
    .eq("id", staffId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) return { error: userFacingError(error, "Une erreur est survenue. Réessayez.") };

  revalidatePath("/dashboard/staff");
  return { error: null };
}

export async function resetStaffPin(
  staffId: string,
  formData: FormData,
): Promise<{ error: string | null }> {
  const pin = String(formData.get("pin") ?? "");
  if (!/^\d{4}$/.test(pin)) {
    return { error: "Le PIN doit comporter exactement 4 chiffres." };
  }

  const restaurant = await requireCurrentRestaurant();
  const supabase = await createClient();

  const { data: target } = await supabase
    .from("staff")
    .select("id, role, is_active")
    .eq("id", staffId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!target) return { error: "Membre introuvable." };

  const { data: sameRole } = await supabase
    .from("staff")
    .select("id, name, pin_hash")
    .eq("restaurant_id", restaurant.restaurantId)
    .eq("role", target.role)
    .eq("is_active", true)
    .neq("id", staffId);

  const clash = (sameRole ?? []).find((member) => verifyPin(pin, member.pin_hash));
  if (clash) {
    return {
      error: `${clash.name} utilise déjà ce PIN pour le rôle ${ROLE_LABEL[target.role]}. Choisissez-en un autre.`,
    };
  }

  const { error } = await supabase
    .from("staff")
    .update({ pin_hash: hashPin(pin) })
    .eq("id", staffId)
    .eq("restaurant_id", restaurant.restaurantId);

  if (error) return { error: userFacingError(error, "Impossible de réinitialiser le PIN.") };

  revalidatePath("/dashboard/staff");
  return { error: null };
}
