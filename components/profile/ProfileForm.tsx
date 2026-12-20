"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateProfileAction } from "@/app/actions/account";
import { fr } from "@/lib/i18n/fr";

export function ProfileForm({
  initialDisplayName,
  initialBio,
}: {
  initialDisplayName: string;
  initialBio: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [bio, setBio] = useState(initialBio);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);

    startTransition(async () => {
      const result = await updateProfileAction({ displayName, bio });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  const inputClass =
    "w-full rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2.5 text-sm text-on-background placeholder:text-on-surface-muted/60 focus:border-primary focus:outline-none";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="profile-display-name"
          className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
        >
          {fr.account.displayNameLabel}
        </label>
        <input
          id="profile-display-name"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={40}
          required
          className={inputClass}
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="profile-bio"
          className="block text-xs font-semibold uppercase tracking-wider text-on-surface-muted"
        >
          {fr.account.bioLabel}
        </label>
        <textarea
          id="profile-bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={200}
          rows={3}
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
      {saved && !error && (
        <p className="rounded-xl border border-success/40 bg-success-container px-3.5 py-2.5 text-sm text-on-success-container">
          {fr.account.saved}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary transition-transform hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "..." : fr.account.save}
      </button>
    </form>
  );
}