"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateDraftStateAction } from "@/app/admin/actions";
import type { DraftStatus } from "@/lib/league/draft-state";
import { fr } from "@/lib/i18n/fr";

const DRAFT_STATUSES: DraftStatus[] = [
  "upcoming",
  "live",
  "paused",
  "completed",
];

export function DraftControlForm({
  initialStatus,
  initialRound,
  initialPick,
  initialCoachId,
  coaches,
}: {
  initialStatus: DraftStatus;
  initialRound: number;
  initialPick: number;
  initialCoachId: number | null;
  coaches: { id: number; name: string; teamName: string }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<DraftStatus>(initialStatus);
  const [currentRound, setCurrentRound] = useState(String(initialRound));
  const [currentPick, setCurrentPick] = useState(String(initialPick));
  const [currentCoachId, setCurrentCoachId] = useState(
    initialCoachId === null ? "" : String(initialCoachId)
  );
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    const parsedRound = Number.parseInt(currentRound, 10);
    const parsedPick = Number.parseInt(currentPick, 10);
    const parsedCoachId =
      currentCoachId === "" ? null : Number.parseInt(currentCoachId, 10);

    startTransition(async () => {
      const result = await updateDraftStateAction({
        status,
        currentRound: parsedRound,
        currentPick: parsedPick,
        currentCoachId: parsedCoachId,
      });
      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      setMessage({ kind: "ok", text: fr.admin.draftUpdated });
      router.refresh();
    });
  }

  const inputClass =
    "w-full rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2 text-sm text-on-background transition-colors focus:border-on-primary-container/70 focus:outline-none focus:ring-2 focus:ring-on-primary-container/20";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-on-surface-muted";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-outline-subtle bg-surface-card p-4 sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="draft-status" className={labelClass}>
            {fr.admin.draftStatusLabel}
          </label>
          <select
            id="draft-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as DraftStatus)}
            className={inputClass}
          >
            {DRAFT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {fr.admin.draftStatuses[value]}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="draft-round" className={labelClass}>
            {fr.admin.draftRoundLabel}
          </label>
          <input
            id="draft-round"
            type="number"
            min={1}
            max={99}
            step={1}
            required
            value={currentRound}
            onChange={(e) => setCurrentRound(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="draft-pick" className={labelClass}>
            {fr.admin.draftPickLabel}
          </label>
          <input
            id="draft-pick"
            type="number"
            min={1}
            max={999}
            step={1}
            required
            value={currentPick}
            onChange={(e) => setCurrentPick(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="draft-coach" className={labelClass}>
            {fr.admin.draftCoachLabel}
          </label>
          <select
            id="draft-coach"
            value={currentCoachId}
            onChange={(e) => setCurrentCoachId(e.target.value)}
            className={inputClass}
          >
            <option value="">{fr.admin.draftCoachNone}</option>
            {coaches.map((coach) => (
              <option key={coach.id} value={coach.id}>
                {coach.name} — {coach.teamName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {message && (
            <p
              role={message.kind === "error" ? "alert" : "status"}
              className={`text-xs ${
                message.kind === "error"
                  ? "text-on-error-container"
                  : "text-on-success-container"
              }`}
            >
              {message.text}
            </p>
          )}
        </div>
        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {fr.admin.draftUpdate}
        </button>
      </div>
    </form>
  );
}
