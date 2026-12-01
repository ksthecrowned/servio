import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CreateRestaurantForm } from "@/components/onboarding/create-restaurant-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Créer votre restaurant — Servio" };

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: membership } = await supabase
    .from("restaurant_members")
    .select("id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (membership) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <CreateRestaurantForm />
    </div>
  );
}
