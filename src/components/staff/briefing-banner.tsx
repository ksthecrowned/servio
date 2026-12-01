"use client";

import { useEffect, useState } from "react";

import { requestAge } from "@/lib/request-status";
import { Button } from "@/components/ui/button";

export type BriefingItem = {
  id: string;
  content: string;
  sent_at: string;
  sent_by_name: string | null;
};

const LS_KEY = "servio_briefings_seen";

function getSeenIds(): Set<string> {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

function persistSeen(ids: string[]) {
  try {
    const merged = [...getSeenIds(), ...ids];
    localStorage.setItem(LS_KEY, JSON.stringify(merged.slice(-200)));
  } catch {}
}

export function BriefingBanner({ briefings }: { briefings: BriefingItem[] }) {
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setSeenIds(getSeenIds());
  }, []);

  if (briefings.length === 0) return null;

  const hasUnseen = briefings.some((b) => !seenIds.has(b.id));

  function dismiss() {
    const ids = briefings.map((b) => b.id);
    persistSeen(ids);
    setSeenIds((prev) => new Set([...prev, ...ids]));
    setExpanded(false);
  }

  return (
    <>
      {hasUnseen ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="flex w-full items-center gap-2.5 rounded-lg border border-orange-500/25 bg-orange-500/10 px-4 py-3 text-left text-sm font-medium text-orange-700 transition-colors hover:bg-orange-500/15 dark:text-orange-400"
        >
          <span aria-hidden>📢</span>
          Nouveau briefing — appuyez pour lire
        </button>
      ) : null}

      {expanded ? (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/40"
          onClick={() => setExpanded(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Briefings du service"
        >
          <div
            className="flex max-h-[80dvh] w-full flex-col gap-4 overflow-y-auto rounded-t-2xl bg-background p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-semibold">Briefings du service</h2>

            <div className="flex flex-col gap-4">
              {briefings.map((briefing) => (
                <div key={briefing.id} className="flex flex-col gap-1 border-b pb-4 last:border-0 last:pb-0">
                  <p className="text-sm leading-relaxed">{briefing.content}</p>
                  <p className="text-xs text-muted-foreground">
                    — {briefing.sent_by_name ?? "Manager"} · {requestAge(briefing.sent_at)}
                  </p>
                </div>
              ))}
            </div>

            <Button onClick={dismiss} className="mt-2">
              Compris
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
