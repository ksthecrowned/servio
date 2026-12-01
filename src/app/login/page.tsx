import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Connexion — Servio" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { error, notice } = await searchParams;
  const noticeText =
    notice === "password_updated"
      ? "Mot de passe mis à jour. Connectez-vous avec le nouveau."
      : null;

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <LoginForm linkError={error === "lien_invalide"} notice={noticeText} />
    </div>
  );
}
