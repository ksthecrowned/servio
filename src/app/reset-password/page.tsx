import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Nouveau mot de passe — Servio" };

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Le callback /auth/callback établit la session avant de rediriger ici.
  // Si pas de session, le lien est invalide ou déjà utilisé.
  if (!user) {
    redirect("/forgot-password?error=lien_invalide");
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <ResetPasswordForm />
    </div>
  );
}
