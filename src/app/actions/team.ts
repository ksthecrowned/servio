"use server";

import { revalidatePath } from "next/cache";

import { appUrl } from "@/lib/app-url";
import { requireCurrentRestaurant } from "@/lib/restaurant";
import { createAdminClient } from "@/lib/supabase/admin";
import { userFacingError } from "@/lib/supabase/errors";

export type TeamActionState = {
  error: string | null;
  success?: string | null;
  values?: { email?: string; fullName?: string };
};

async function findAuthUserIdByEmail(
  admin: ReturnType<typeof createAdminClient>,
  email: string,
): Promise<string | null> {
  const normalized = email.toLowerCase();
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      console.error("[team] listUsers", error.message);
      return null;
    }
    const match = data.users.find((user) => user.email?.toLowerCase() === normalized);
    if (match) return match.id;
    if (data.users.length < 200) break;
  }
  return null;
}

/** Invite a dashboard manager by e-mail (Auth invite + membership). */
export async function inviteManager(
  _prev: TeamActionState,
  formData: FormData,
): Promise<TeamActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const values = { email, fullName };

  if (!email || !email.includes("@")) {
    return { error: "Indiquez une adresse e-mail valide.", values };
  }

  const restaurant = await requireCurrentRestaurant();
  if (restaurant.role !== "owner" && restaurant.role !== "manager") {
    return { error: "Action non autorisée.", values };
  }

  const admin = createAdminClient();
  const redirectTo = `${appUrl()}/auth/accept?next=/dashboard`;

  let userId: string | null = null;
  let invitedFresh = false;

  const invite = await admin.auth.admin.inviteUserByEmail(email, {
    data: fullName ? { full_name: fullName } : undefined,
    redirectTo,
  });

  if (invite.data.user?.id) {
    userId = invite.data.user.id;
    invitedFresh = true;
  } else {
    userId = await findAuthUserIdByEmail(admin, email);
    if (!userId) {
      if (invite.error) console.error("[team] inviteUserByEmail", invite.error);
      return {
        error: "Impossible d’inviter cet e-mail. Vérifiez l’adresse et réessayez.",
        values,
      };
    }
  }

  const { data: existing } = await admin
    .from("restaurant_members")
    .select("id, role")
    .eq("restaurant_id", restaurant.restaurantId)
    .eq("user_id", userId)
    .maybeSingle();

  if (existing) {
    return {
      error:
        existing.role === "owner"
          ? "Cette personne est déjà propriétaire de ce restaurant."
          : "Cette personne est déjà membre de l’équipe.",
      values,
    };
  }

  const { data: otherMembership } = await admin
    .from("restaurant_members")
    .select("id")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();

  if (otherMembership) {
    return {
      error: "Ce compte gère déjà un autre restaurant.",
      values,
    };
  }

  const { error: memberError } = await admin.from("restaurant_members").insert({
    restaurant_id: restaurant.restaurantId,
    user_id: userId,
    role: "manager",
  });

  if (memberError) {
    return {
      error: userFacingError(memberError, "Impossible d’ajouter le gérant."),
      values,
    };
  }

  revalidatePath("/dashboard/staff");
  return {
    error: null,
    success: invitedFresh
      ? `Invitation envoyée à ${email}.`
      : `${email} a accès au tableau de bord et peut se connecter avec son mot de passe actuel.`,
    values: { email: "", fullName: "" },
  };
}

export async function removeManager(memberId: string): Promise<{ error: string | null }> {
  const restaurant = await requireCurrentRestaurant();
  if (restaurant.role !== "owner") {
    return { error: "Seul le propriétaire peut retirer un gérant." };
  }

  const admin = createAdminClient();
  const { data: row } = await admin
    .from("restaurant_members")
    .select("id, role")
    .eq("id", memberId)
    .eq("restaurant_id", restaurant.restaurantId)
    .maybeSingle();

  if (!row) return { error: "Membre introuvable." };
  if (row.role === "owner") return { error: "Impossible de retirer le propriétaire." };

  const { error } = await admin.from("restaurant_members").delete().eq("id", memberId);
  if (error) return { error: userFacingError(error, "Impossible de retirer ce membre.") };

  revalidatePath("/dashboard/staff");
  return { error: null };
}
