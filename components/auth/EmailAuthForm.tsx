"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { signInEmailAction, signUpEmailAction } from "@/app/actions/auth";
import { fr } from "@/lib/i18n/fr";

export function EmailAuthForm({
  mode,
  redirectTo,
}: {
  mode: "signin" | "signup";
  redirectTo?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");
    const name = String(formData.get("name") ?? "");

    startTransition(async () => {
      const result =
        mode === "signin"
          ? await signInEmailAction({ email, password, redirectTo })
          : await signUpEmailAction({ name, email, password, redirectTo });

      if (!result.ok) {
        setError(result.error);
        return;
      }
      window.location.assign(result.redirectTo);
    });
  }

  const inputClass =
    "w-full rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2.5 text-sm text-on-background placeholder:text-on-surface-muted/60 transition-colors focus:border-on-primary-container/70 focus:outline-none focus:ring-2 focus:ring-on-primary-container/20";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {mode === "signup" && (
        <div className="space-y-1.5">
          <label
            htmlFor="auth-name"
            className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
          >
            {fr.auth.nameLabel}
          </label>
          <input
            id="auth-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            className={inputClass}
          />
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="auth-email"
          className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
        >
          {fr.auth.emailLabel}
        </label>
        <input
          id="auth-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={inputClass}
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="auth-password"
          className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
        >
          {fr.auth.passwordLabel}
        </label>
        <input
          id="auth-password"
          name="password"
          type="password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          required
          minLength={mode === "signin" ? undefined : 8}
          className={inputClass}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-error/40 bg-error-container px-3.5 py-2.5 text-sm text-on-error-container"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending
          ? fr.auth.loading
          : mode === "signin"
            ? fr.auth.signIn
            : fr.auth.signUp}
      </button>
    </form>
  );
}