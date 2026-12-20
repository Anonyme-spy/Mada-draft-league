"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { authClient } from "@/lib/auth/client";
import { fr } from "@/lib/i18n/fr";

export function SignOutButton() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      await authClient.signOut();
      router.push("/");
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      className="rounded-xl border border-outline-subtle bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-on-surface-card transition-colors hover:border-error/50 hover:text-on-error-container disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isPending ? "..." : fr.auth.signOut}
    </button>
  );
}