"use client";

import { useState, useTransition } from "react";
import { authClient } from "@/lib/auth/client";
import { sanitizeRedirectTo } from "@/lib/auth/redirect";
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
      const origin = window.location.origin;
      let callbackURL = `${origin}/compte`;
      if (mode === "signin" && redirectTo) {
        const safe = sanitizeRedirectTo(redirectTo, "/compte");
        if (safe !== "/compte") {
          callbackURL = `${origin}/compte?redirectTo=${encodeURIComponent(safe)}`;
        }
      }

      try {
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
          setError(
            mode === "link"
              ? fr.auth.errors.discordAlreadyLinked
              : fr.auth.errors.discordFailed
          );
        }
      } catch {
        setError(
          mode === "link"
            ? fr.auth.errors.discordAlreadyLinked
            : fr.auth.errors.discordFailed
        );
      }
    });
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={isPending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-outline bg-surface-elevated px-4 py-2.5 text-sm font-bold text-on-background transition-colors hover:border-primary/50 hover:bg-surface-card disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span>{mode === "signin" ? fr.auth.discordButton : fr.auth.discordLink}</span>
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