"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateProfileAction } from "@/app/actions/account";
import { fr } from "@/lib/i18n/fr";

const DISPLAY_NAME_MAX = 40;
const BIO_MAX = 200;
const FAVORITE_POKEMON_MAX = 60;

export function ProfileForm({
  initialDisplayName,
  initialBio,
  initialFavoritePokemon,
  initialFavoriteCoachId,
  coaches,
}: {
  initialDisplayName: string;
  initialBio: string;
  initialFavoritePokemon: string;
  initialFavoriteCoachId: number | null;
  coaches: { id: number; name: string; teamName: string }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const initialCoachValue =
    initialFavoriteCoachId === null ? "" : String(initialFavoriteCoachId);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [bio, setBio] = useState(initialBio);
  const [favoritePokemon, setFavoritePokemon] = useState(
    initialFavoritePokemon
  );
  const [favoriteCoachId, setFavoriteCoachId] = useState(initialCoachValue);
  const [savedSnapshot, setSavedSnapshot] = useState({
    displayName: initialDisplayName,
    bio: initialBio,
    favoritePokemon: initialFavoritePokemon,
    favoriteCoachId: initialCoachValue,
  });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dirty =
    displayName !== savedSnapshot.displayName ||
    bio !== savedSnapshot.bio ||
    favoritePokemon !== savedSnapshot.favoritePokemon ||
    favoriteCoachId !== savedSnapshot.favoriteCoachId;

  function clearFeedback() {
    setError(null);
    setSaved(false);
  }

  function handleReset() {
    setDisplayName(savedSnapshot.displayName);
    setBio(savedSnapshot.bio);
    setFavoritePokemon(savedSnapshot.favoritePokemon);
    setFavoriteCoachId(savedSnapshot.favoriteCoachId);
    clearFeedback();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearFeedback();

    const parsedFavoriteCoachId =
      favoriteCoachId === "" ? null : Number.parseInt(favoriteCoachId, 10);

    startTransition(async () => {
      try {
        const result = await updateProfileAction({
          displayName,
          bio,
          favoritePokemon,
          favoriteCoachId: parsedFavoriteCoachId,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }

        const nextSnapshot = {
          displayName: displayName.trim(),
          bio: bio.trim(),
          favoritePokemon: favoritePokemon.trim(),
          favoriteCoachId,
        };
        setDisplayName(nextSnapshot.displayName);
        setBio(nextSnapshot.bio);
        setFavoritePokemon(nextSnapshot.favoritePokemon);
        setSavedSnapshot(nextSnapshot);
        setSaved(true);
        router.refresh();
      } catch {
        setError(fr.account.errors.generic);
      }
    });
  }

  const inputClass =
    "w-full rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2.5 text-sm text-on-background placeholder:text-on-surface-muted/60 focus:border-primary focus:outline-none";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-on-surface-muted";
  const counterClass = "text-[11px] tabular-nums text-on-surface-muted";
  const hasCurrentCoach = coaches.some(
    (coach) => String(coach.id) === favoriteCoachId
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="profile-display-name" className={labelClass}>
              {fr.account.displayNameLabel}
            </label>
            <span className={counterClass}>
              {fr.account.charCount(displayName.length, DISPLAY_NAME_MAX)}
            </span>
          </div>
          <input
            id="profile-display-name"
            type="text"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              clearFeedback();
            }}
            maxLength={DISPLAY_NAME_MAX}
            required
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="profile-favorite-pokemon" className={labelClass}>
              {fr.account.favoritePokemonLabel}
            </label>
            <span className={counterClass}>
              {fr.account.charCount(
                favoritePokemon.length,
                FAVORITE_POKEMON_MAX
              )}
            </span>
          </div>
          <input
            id="profile-favorite-pokemon"
            type="text"
            value={favoritePokemon}
            onChange={(e) => {
              setFavoritePokemon(e.target.value);
              clearFeedback();
            }}
            maxLength={FAVORITE_POKEMON_MAX}
            placeholder={fr.account.favoritePokemonPlaceholder}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="profile-favorite-coach" className={labelClass}>
          {fr.account.favoriteCoachLabel}
        </label>
        <select
          id="profile-favorite-coach"
          value={favoriteCoachId}
          onChange={(e) => {
            setFavoriteCoachId(e.target.value);
            clearFeedback();
          }}
          className={inputClass}
        >
          <option value="">{fr.account.favoriteCoachNone}</option>
          {!hasCurrentCoach && favoriteCoachId !== "" && (
            <option value={favoriteCoachId}>
              Coach #{favoriteCoachId}
            </option>
          )}
          {coaches.map((coach) => (
            <option key={coach.id} value={coach.id}>
              {coach.name} — {coach.teamName}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="profile-bio" className={labelClass}>
            {fr.account.bioLabel}
          </label>
          <span className={counterClass}>
            {fr.account.charCount(bio.length, BIO_MAX)}
          </span>
        </div>
        <textarea
          id="profile-bio"
          value={bio}
          onChange={(e) => {
            setBio(e.target.value);
            clearFeedback();
          }}
          maxLength={BIO_MAX}
          rows={4}
          className={`${inputClass} resize-y`}
        />
      </div>

      <div className="space-y-2" aria-live="polite">
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-error/40 bg-error-container px-3.5 py-2.5 text-sm text-on-error-container"
          >
            {error}
          </p>
        )}
        {saved && !error && (
          <p
            role="status"
            className="rounded-xl border border-success/40 bg-success-container px-3.5 py-2.5 text-sm text-on-success-container"
          >
            {fr.account.saved}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={isPending || !dirty}
          className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary transition-transform hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? fr.account.saving : fr.account.save}
        </button>
        <button
          type="button"
          onClick={handleReset}
          disabled={isPending || !dirty}
          className="rounded-xl border border-outline-subtle bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-on-surface-muted transition-colors hover:border-primary/50 hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-60"
        >
          {fr.account.reset}
        </button>
      </div>
    </form>
  );
}
