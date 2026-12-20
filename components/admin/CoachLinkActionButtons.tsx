"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  approveCoachLinkAction,
  rejectCoachLinkAction,
  revokeCoachLinkAction,
} from "@/app/admin/actions";
import { fr } from "@/lib/i18n/fr";

export function CoachLinkActionButtons({
  linkId,
  mode,
}: {
  linkId: number;
  mode: "pending" | "approved";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  function run(
    action: (id: number) => Promise<{ ok: true } | { ok: false; error: string }>,
    successText: string
  ) {
    setMessage(null);
    startTransition(async () => {
      const result = await action(linkId);
      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      setMessage({ kind: "ok", text: successText });
      router.refresh();
    });
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        {mode === "pending" ? (
          <>
            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                run(approveCoachLinkAction, fr.admin.linkApproved)
              }
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-on-primary transition-transform hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {fr.admin.approve}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(rejectCoachLinkAction, fr.admin.linkRejected)}
              className="rounded-lg border border-outline-subtle bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-on-surface-card transition-colors hover:border-error/50 hover:text-on-error-container disabled:cursor-not-allowed disabled:opacity-60"
            >
              {fr.admin.reject}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={isPending}
            onClick={() => run(revokeCoachLinkAction, fr.admin.linkRevoked)}
            className="rounded-lg border border-outline-subtle bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-on-surface-card transition-colors hover:border-error/50 hover:text-on-error-container disabled:cursor-not-allowed disabled:opacity-60"
          >
            {fr.admin.revoke}
          </button>
        )}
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
    </div>
  );
}