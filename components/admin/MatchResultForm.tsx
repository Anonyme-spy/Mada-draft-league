"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { publishMatchResultAction } from "@/app/admin/actions";
import { fr } from "@/lib/i18n/fr";

export type AdminMatchOption = {
  id: string;
  label: string;
  scoreA?: number;
  scoreB?: number;
  diffA?: number;
  replayUrl?: string | null;
};

export function MatchResultForm({
  matches,
}: {
  matches: AdminMatchOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const firstMatch = matches[0];
  const [matchKey, setMatchKey] = useState(firstMatch?.id ?? "");
  const [scoreA, setScoreA] = useState(
    firstMatch?.scoreA !== undefined ? String(firstMatch.scoreA) : "2"
  );
  const [scoreB, setScoreB] = useState(
    firstMatch?.scoreB !== undefined ? String(firstMatch.scoreB) : "0"
  );
  const [diffA, setDiffA] = useState(
    firstMatch?.diffA !== undefined ? String(firstMatch.diffA) : "0"
  );
  const [replayUrl, setReplayUrl] = useState(firstMatch?.replayUrl ?? "");
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  if (matches.length === 0) {
    return (
      <p className="rounded-2xl border border-outline-subtle bg-surface-card px-4 py-5 text-sm text-on-surface-muted">
        {fr.admin.noMatchesAvailable}
      </p>
    );
  }

  function handleMatchChange(nextKey: string) {
    setMatchKey(nextKey);
    setMessage(null);
    const selected = matches.find((m) => m.id === nextKey);
    if (!selected) return;
    setScoreA(selected.scoreA !== undefined ? String(selected.scoreA) : "2");
    setScoreB(selected.scoreB !== undefined ? String(selected.scoreB) : "0");
    setDiffA(selected.diffA !== undefined ? String(selected.diffA) : "0");
    setReplayUrl(selected.replayUrl ?? "");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    const parsedScoreA = Number.parseInt(scoreA, 10);
    const parsedScoreB = Number.parseInt(scoreB, 10);
    const parsedDiffA = Number.parseInt(diffA, 10);

    startTransition(async () => {
      const result = await publishMatchResultAction({
        matchKey,
        scoreA: parsedScoreA,
        scoreB: parsedScoreB,
        diffA: parsedDiffA,
        replayUrl: replayUrl.trim() || null,
      });
      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      setMessage({ kind: "ok", text: fr.admin.resultSaved });
      router.refresh();
    });
  }

  const inputClass =
    "w-full rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2 text-sm text-on-background placeholder:text-on-surface-muted/60 transition-colors focus:border-on-primary-container/70 focus:outline-none focus:ring-2 focus:ring-on-primary-container/20";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-on-surface-muted";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-outline-subtle bg-surface-card p-4 sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="result-match" className={labelClass}>
            {fr.admin.matchSelectLabel}
          </label>
          <select
            id="result-match"
            value={matchKey}
            onChange={(e) => handleMatchChange(e.target.value)}
            className={inputClass}
          >
            {matches.map((match) => (
              <option key={match.id} value={match.id}>
                {match.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="result-score-a" className={labelClass}>
            {fr.admin.scoreALabel}
          </label>
          <input
            id="result-score-a"
            type="number"
            min={0}
            max={99}
            step={1}
            required
            value={scoreA}
            onChange={(e) => setScoreA(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="result-score-b" className={labelClass}>
            {fr.admin.scoreBLabel}
          </label>
          <input
            id="result-score-b"
            type="number"
            min={0}
            max={99}
            step={1}
            required
            value={scoreB}
            onChange={(e) => setScoreB(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="result-diff-a" className={labelClass}>
            {fr.admin.diffALabel}
          </label>
          <input
            id="result-diff-a"
            type="number"
            min={-99}
            max={99}
            step={1}
            required
            value={diffA}
            onChange={(e) => setDiffA(e.target.value)}
            className={`${inputClass} tabular-nums`}
          />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <label htmlFor="result-replay-url" className={labelClass}>
            {fr.admin.replayUrlLabel}
          </label>
          <input
            id="result-replay-url"
            type="url"
            value={replayUrl}
            onChange={(e) => setReplayUrl(e.target.value)}
            placeholder={fr.admin.replayUrlPlaceholder}
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {fr.admin.publishResult}
        </button>
      </div>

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
    </form>
  );
}
