"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { safeNextPath } from "@/lib/app-url";
import { createClient } from "@/lib/supabase/client";

/**
 * Client landing for invite / implicit-flow links that put tokens in the URL
 * hash (inviteUserByEmail does not use PKCE). The browser client picks up the
 * session, then we route to `next`.
 */
function AcceptInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNextPath(searchParams.get("next"));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let settled = false;

    async function finish(path: string) {
      if (settled) return;
      settled = true;
      router.replace(path);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) return;
      if (event === "PASSWORD_RECOVERY") {
        void finish("/reset-password");
        return;
      }
      if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
        void finish(next);
      }
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError) {
        setError("Lien invalide ou expiré.");
        return;
      }
      if (data.session) {
        void finish(next);
      }
    });

    const timeout = window.setTimeout(() => {
      if (!settled) {
        setError("Lien invalide ou expiré. Demandez une nouvelle invitation.");
      }
    }, 8000);

    return () => {
      subscription.unsubscribe();
      window.clearTimeout(timeout);
    };
  }, [next, router]);

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <p className="text-sm text-muted-foreground">
        {error ?? "Connexion en cours…"}
      </p>
    </div>
  );
}

export default function AuthAcceptPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-6">
          <p className="text-sm text-muted-foreground">Connexion en cours…</p>
        </div>
      }
    >
      <AcceptInner />
    </Suspense>
  );
}
