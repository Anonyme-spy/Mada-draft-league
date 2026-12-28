"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { requestCoachLinkAction } from "@/app/actions/account";
import { fr } from "@/lib/i18n/fr";

export function CoachLinkRequestForm({
  coaches,
}: {
  coaches: { id: number; name: string; teamName: string }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [coachId, setCoachId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<"approved" | "pending" | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSent(null);

    const parsed = Number.parseInt(coachId, 10);
    if (!Number.isInteger(parsed)) {
      setError(fr.account.errors.coachSelect);
      return;
    }

    startTransition(async () => {
      const result = await requestCoachLinkAction(parsed);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSent(result.autoApproved ? "approved" : "pending");
      setCoachId("");
      router.refresh();
    });
  }

  if (coaches.length === 0) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="coach-select"
          className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
        >
          {fr.account.coachSelectLabel}
        </label>
        <select
          id="coach-select"
          value={coachId}
          onChange={(e) => setCoachId(e.target.value)}
          required
          className="w-full rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2.5 text-sm text-on-background transition-colors focus:border-on-primary-container/70 focus:outline-none focus:ring-2 focus:ring-on-primary-container/20"
        >
          <option value="">—</option>
          {coaches.map((coach) => (
            <option key={coach.id} value={coach.id}>
              {coach.name} — {coach.teamName}
            </option>
          ))}
        </select>
      </div>

      <div aria-live="polite" className="space-y-2">
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-error/40 bg-error-container px-3.5 py-2.5 text-sm text-on-error-container"
          >
            {error}
          </p>
        )}
        {sent && !error && (
          <p
            role="status"
            className="rounded-xl border border-success/40 bg-success-container px-3.5 py-2.5 text-sm text-on-success-container"
          >
            {sent === "approved"
              ? fr.account.coachRequestApproved
              : fr.account.coachRequestSent}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? fr.auth.loading : fr.account.coachRequestSubmit}
      </button>
    </form>
  );
}