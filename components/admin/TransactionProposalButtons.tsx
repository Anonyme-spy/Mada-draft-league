"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import { reviewTransactionAction } from "@/app/admin/actions";
import { fr } from "@/lib/i18n/fr";

export function TransactionProposalButtons({
  proposalId,
}: {
  proposalId: number;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{
    kind: "ok" | "error";
    text: string;
  } | null>(null);

  function handleReview(status: "approved" | "rejected") {
    setMessage(null);
    startTransition(async () => {
      const result = await reviewTransactionAction(proposalId, status);
      if (!result.ok) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      setMessage({
        kind: "ok",
        text:
          status === "approved"
            ? fr.admin.transactionApproved
            : fr.admin.transactionRejected,
      });
      router.refresh();
    });
  }

  return (
    <div className="shrink-0 space-y-1.5 sm:text-right">
      <div className="flex flex-wrap gap-2 sm:justify-end">
        <button
          type="button"
          disabled={isPending}
          aria-busy={isPending}
          onClick={() => handleReview("approved")}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{fr.admin.validate}</span>
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleReview("rejected")}
          className="inline-flex items-center gap-1.5 rounded-lg border border-outline-subtle bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-on-surface-card transition-colors hover:border-error/50 hover:text-on-error-container disabled:cursor-not-allowed disabled:opacity-60"
        >
          <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{fr.admin.refuse}</span>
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
    </div>
  );
}
