"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { clearKickoffAction, saveKickoffAction } from "@/app/admin/actions";
import { fr } from "@/lib/i18n/fr";

export function KickoffEditor({
  matchKey,
  initialLocalValue,
}: {
  matchKey: string;
  initialLocalValue: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialLocalValue);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const result = await saveKickoffAction(matchKey, value);
      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      setMessage({ kind: "ok", text: fr.admin.kickoffSaved });
      router.refresh();
    });
  }

  function handleClear() {
    setMessage(null);
    startTransition(async () => {
      const result = await clearKickoffAction(matchKey);
      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      setValue("");
      setMessage({ kind: "ok", text: fr.admin.kickoffCleared });
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSave} className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`kickoff-${matchKey}`} className="sr-only">
          {fr.admin.kickoffInputLabel}
        </label>
        <input
          id={`kickoff-${matchKey}`}
          type="datetime-local"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required
          className="rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2 text-sm tabular-nums text-on-background transition-colors focus:border-on-primary-container/70 focus:outline-none focus:ring-2 focus:ring-on-primary-container/20"
        />
        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {fr.admin.save}
        </button>
        <button
          type="button"
          onClick={handleClear}
          disabled={isPending}
          className="rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2 text-xs font-semibold text-on-surface-muted transition-colors hover:border-error/50 hover:text-on-error-container disabled:cursor-not-allowed disabled:opacity-60"
        >
          {fr.admin.clear}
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