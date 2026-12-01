import { Sparkles } from "lucide-react";
import { notFound } from "next/navigation";

import { SessionFeedbackForm } from "@/components/menu/session-feedback-form";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function SessionFeedbackPage(
  props: PageProps<"/menu/[restaurant]/[branch]/feedback/[sessionId]">,
) {
  const { restaurant: restaurantSlug, branch: branchSlug, sessionId } = await props.params;
  const admin = createAdminClient();

  const { data: session } = await admin
    .from("table_sessions")
    .select(
      "id, status, restaurant_tables!table_sessions_table_id_fkey(label), branches!table_sessions_branch_id_fkey!inner(slug, restaurants!inner(id, name, slug))",
    )
    .eq("id", sessionId)
    .maybeSingle();

  const branch = session?.branches as unknown as {
    slug: string;
    restaurants: { id: string; name: string; slug: string };
  } | null;

  if (
    !session ||
    branch?.slug !== branchSlug ||
    branch?.restaurants?.slug !== restaurantSlug
  ) {
    notFound();
  }

  if (session.status !== "closed") {
    notFound();
  }

  const tableLabel =
    (session.restaurant_tables as unknown as { label: string } | null)?.label ?? null;

  const { data: existing } = await admin
    .from("feedback")
    .select("id")
    .eq("table_session_id", sessionId)
    .maybeSingle();

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6 p-4 pb-20">
      <div className="pt-8 text-center">
        <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
          <Sparkles size={26} />
        </div>
        <p className="text-sm text-muted-foreground">{branch?.restaurants?.name}</p>
        <h1 className="mt-1 text-2xl font-semibold">Votre avis nous tient à cœur</h1>
        {tableLabel && (
          <p className="mt-1 text-sm text-muted-foreground">
            Table {tableLabel}
          </p>
        )}
      </div>

      {existing ? (
        <div className="rounded-2xl border border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] bg-card p-6 text-center">
          <p className="font-semibold">Merci pour votre retour !</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Votre avis a déjà été enregistré pour cette session.
          </p>
        </div>
      ) : (
        <SessionFeedbackForm
          sessionId={sessionId}
          restaurantId={branch!.restaurants.id}
          restaurantSlug={restaurantSlug}
          branchSlug={branchSlug}
        />
      )}
    </div>
  );
}
