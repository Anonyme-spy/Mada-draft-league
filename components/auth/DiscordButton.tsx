"use client";

import { useState, useTransition } from "react";
import { authClient } from "@/lib/auth/client";
import { buildDiscordCallbackUrl, getDiscordAuthErrorMessage } from "@/lib/auth/discord";
import { fr } from "@/lib/i18n/fr";

export function DiscordButton({
  mode,
  redirectTo,
}: {
  mode: "signin" | "link";
  redirectTo?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      try {
        const callbackURL = buildDiscordCallbackUrl(
          window.location.origin,
          mode,
          redirectTo
        );
        const result =
          mode === "signin"
            ? await authClient.signIn.social({
                provider: "discord",
                callbackURL,
              })
            : await authClient.linkSocial({
                provider: "discord",
                callbackURL,
              });

        if (result && "error" in result && result.error) {
          setError(getDiscordAuthErrorMessage(result.error, mode));
        }
      } catch (error) {
        setError(getDiscordAuthErrorMessage(error, mode));
      }
    });
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        aria-busy={isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-outline bg-surface-elevated px-4 py-2.5 text-sm font-bold text-on-background transition-colors hover:border-on-primary-container/60 hover:bg-surface-card hover:text-on-primary-container disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>
          {isPending
            ? fr.auth.loading
            : mode === "signin"
              ? fr.auth.discordButton
              : fr.auth.discordLink}
        </span>
      </button>
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-error/40 bg-error-container px-3.5 py-2 text-sm text-on-error-container"
        >
          {error}
        </p>
      )}
    </div>
  );
}
