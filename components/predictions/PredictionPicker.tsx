"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { savePredictionAction } from "@/app/pronostics/actions";

export function PredictionPicker({
  matchKey,
  coachA,
  coachB,
  selectedPickId,
}: {
  matchKey: string;
  coachA: { id: number; name: string };
  coachB: { id: number; name: string };
  selectedPickId: number | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useState<number | null>(selectedPickId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelected(selectedPickId);
  }, [selectedPickId]);

  function pick(coachId: number) {
    setError(null);
    startTransition(async () => {
      const result = await savePredictionAction(matchKey, coachId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSelected(coachId);
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {[coachA, coachB].map((coach) => {
          const active = selected === coach.id;
          return (
            <button
              key={coach.id}
              type="button"
              disabled={isPending}
              onClick={() => pick(coach.id)}
              aria-pressed={active}
              aria-busy={isPending}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                active
                  ? "border-on-primary-container/60 bg-primary/25 text-on-primary-container"
                  : "border-outline-subtle bg-surface-elevated text-on-surface-card hover:border-on-primary-container/45 hover:text-on-background"
              }`}
            >
              {active && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              <span className="truncate">{coach.name}</span>
            </button>
          );
        })}
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-error/40 bg-error-container px-3 py-2 text-xs text-on-error-container"
        >
          {error}
        </p>
      )}
    </div>
  );
}