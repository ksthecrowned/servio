import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { safeNextPath } from "@/lib/app-url";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";
import type { EmailOtpType } from "@supabase/supabase-js";

/**
 * Handles auth email links (confirm signup, recovery, invite) that land with
 * either a PKCE `code` or a `token_hash` + `type` query pair.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"));
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = process.env.NODE_ENV === "development";

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl(), supabaseAnonKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          /* ignore when cookies() is read-only */
        }
      },
    },
  });

  let ok = false;

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
    if (error) console.error("[auth/callback] exchangeCodeForSession", error.message);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
    if (error) console.error("[auth/callback] verifyOtp", error.message);
  }

  const redirectBase =
    !isLocal && forwardedHost ? `https://${forwardedHost}` : origin;

  if (ok) {
    return NextResponse.redirect(`${redirectBase}${next}`);
  }

  const failPath =
    next.startsWith("/reset-password") || type === "recovery"
      ? "/forgot-password?error=lien_invalide"
      : "/login?error=lien_invalide";

  return NextResponse.redirect(`${redirectBase}${failPath}`);
}
