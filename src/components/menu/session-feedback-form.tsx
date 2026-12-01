"use client";

import { Star, ThumbsDown, ThumbsUp } from "lucide-react";
import { useActionState, useState } from "react";

import { submitSessionFeedback, type SessionFeedbackState } from "@/app/actions/feedback";
import {
  GUEST_CTA,
  GUEST_CTA_GHOST,
  GUEST_TEXTAREA,
} from "@/lib/guest-styles";
import { cn } from "@/lib/utils";

const DIMENSIONS: { key: string; label: string }[] = [
  { key: "food_rating", label: "Nourriture" },
  { key: "service_rating", label: "Service" },
  { key: "experience_rating", label: "Expérience" },
  { key: "ambiance", label: "Ambiance" },
  { key: "value_for_money", label: "Rapport qualité/prix" },
];

function StarRow({
  name,
  label,
  value,
  onChange,
}: {
  name: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium">{label}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            className="p-0.5 transition-transform active:scale-90"
            aria-label={`${star} étoile${star > 1 ? "s" : ""}`}
          >
            <Star
              size={28}
              className={cn(
                "transition-colors",
                (hover || value) >= star
                  ? "fill-amber-400 stroke-amber-400"
                  : "fill-transparent stroke-muted-foreground/40",
              )}
            />
          </button>
        ))}
      </div>
      <input type="hidden" name={name} value={value || ""} />
    </div>
  );
}

const INITIAL: SessionFeedbackState = { status: "idle" };

export function SessionFeedbackForm({
  sessionId,
  restaurantId,
  restaurantSlug,
  branchSlug,
}: {
  sessionId: string;
  restaurantId: string;
  restaurantSlug: string;
  branchSlug: string;
}) {
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [wouldRecommend, setWouldRecommend] = useState<boolean | null>(null);
  const [state, action, pending] = useActionState(submitSessionFeedback, INITIAL);

  if (state.status === "success") {
    return (
      <div className="flex flex-col items-center gap-5 py-8 text-center">
        <div className="grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
          <ThumbsUp size={28} />
        </div>
        <div>
          <p className="text-xl font-semibold">Merci pour votre retour !</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Votre avis nous aide à améliorer votre prochaine visite.
          </p>
        </div>
        <a
          href={`/menu/${restaurantSlug}/${branchSlug}`}
          className={cn(GUEST_CTA_GHOST, "mt-2 w-auto px-8")}
        >
          Retour à l'accueil
        </a>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="sessionId" value={sessionId} />
      <input type="hidden" name="restaurantId" value={restaurantId} />

      <div className="flex flex-col gap-4 rounded-2xl border border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] bg-card p-5">
        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Votre expérience
        </p>
        {DIMENSIONS.map((dim) => (
          <StarRow
            key={dim.key}
            name={dim.key}
            label={dim.label}
            value={ratings[dim.key] ?? 0}
            onChange={(v) => setRatings((prev) => ({ ...prev, [dim.key]: v }))}
          />
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] bg-card p-5">
        <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Recommanderiez-vous ce restaurant ?
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setWouldRecommend(true)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-full border py-3 text-sm font-semibold transition-colors",
              wouldRecommend === true
                ? "border-transparent bg-primary text-primary-foreground"
                : "border-[color-mix(in_oklab,var(--foreground)_12%,transparent)] text-foreground hover:bg-muted/60",
            )}
          >
            <ThumbsUp size={16} /> Oui
          </button>
          <button
            type="button"
            onClick={() => setWouldRecommend(false)}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-full border py-3 text-sm font-semibold transition-colors",
              wouldRecommend === false
                ? "border-transparent bg-destructive text-destructive-foreground"
                : "border-[color-mix(in_oklab,var(--foreground)_12%,transparent)] text-foreground hover:bg-muted/60",
            )}
          >
            <ThumbsDown size={16} /> Non
          </button>
        </div>
        {wouldRecommend !== null && (
          <input type="hidden" name="would_recommend" value={String(wouldRecommend)} />
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="improvement_text" className="text-sm font-medium">
          Un commentaire ou suggestion ? <span className="text-muted-foreground">(optionnel)</span>
        </label>
        <textarea
          id="improvement_text"
          name="improvement_text"
          placeholder="Partagez votre expérience, ce que vous avez aimé ou ce qui pourrait être amélioré…"
          maxLength={1000}
          className={GUEST_TEXTAREA}
        />
      </div>

      {state.status === "error" && (
        <p className="text-sm text-destructive">{state.message}</p>
      )}

      <button type="submit" disabled={pending} className={GUEST_CTA}>
        {pending ? "Envoi en cours…" : "Envoyer mon avis"}
      </button>
    </form>
  );
}
