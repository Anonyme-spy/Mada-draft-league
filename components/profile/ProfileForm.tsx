"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Award, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { updateProfileAction } from "@/app/actions/account";
import { fr } from "@/lib/i18n/fr";

const DISPLAY_NAME_MAX = 40;
const BIO_MAX = 200;
const FAVORITE_POKEMON_MAX = 60;
const SHOWDOWN_USERNAME_MAX = 40;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return (name.trim() || "?").slice(0, 2).toUpperCase();
}

export function ProfileForm({
  initialDisplayName,
  initialBio,
  initialFavoritePokemon,
  initialFavoriteCoachId,
  initialShowdownUsername = "",
  initialNotifyPredictions = true,
  initialNotifyTransactions = true,
  coaches,
  userEmail,
  userImage,
  isApprovedCoach,
  isAdmin = false,
}: {
  initialDisplayName: string;
  initialBio: string;
  initialFavoritePokemon: string;
  initialFavoriteCoachId: number | null;
  initialShowdownUsername?: string;
  initialNotifyPredictions?: boolean;
  initialNotifyTransactions?: boolean;
  coaches: { id: number; name: string; teamName: string }[];
  userEmail: string;
  userImage: string | null;
  isApprovedCoach: boolean;
  isAdmin?: boolean;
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
  const [showdownUsername, setShowdownUsername] = useState(
    initialShowdownUsername
  );
  const [notifyPredictions, setNotifyPredictions] = useState(
    initialNotifyPredictions
  );
  const [notifyTransactions, setNotifyTransactions] = useState(
    initialNotifyTransactions
  );
  const [savedSnapshot, setSavedSnapshot] = useState({
    displayName: initialDisplayName,
    bio: initialBio,
    favoritePokemon: initialFavoritePokemon,
    favoriteCoachId: initialCoachValue,
    showdownUsername: initialShowdownUsername,
    notifyPredictions: initialNotifyPredictions,
    notifyTransactions: initialNotifyTransactions,
  });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const dirty =
    displayName !== savedSnapshot.displayName ||
    bio !== savedSnapshot.bio ||
    favoritePokemon !== savedSnapshot.favoritePokemon ||
    favoriteCoachId !== savedSnapshot.favoriteCoachId ||
    showdownUsername !== savedSnapshot.showdownUsername ||
    notifyPredictions !== savedSnapshot.notifyPredictions ||
    notifyTransactions !== savedSnapshot.notifyTransactions;

  function clearFeedback() {
    setError(null);
    setSaved(false);
  }

  function handleReset() {
    setDisplayName(savedSnapshot.displayName);
    setBio(savedSnapshot.bio);
    setFavoritePokemon(savedSnapshot.favoritePokemon);
    setFavoriteCoachId(savedSnapshot.favoriteCoachId);
    setShowdownUsername(savedSnapshot.showdownUsername);
    setNotifyPredictions(savedSnapshot.notifyPredictions);
    setNotifyTransactions(savedSnapshot.notifyTransactions);
    clearFeedback();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearFeedback();

    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      try {
        const result = await updateProfileAction(formData);
        if (!result.ok) {
          setError(result.error);
          return;
        }

        const nextSnapshot = {
          displayName: displayName.trim(),
          bio: bio.trim(),
          favoritePokemon: favoritePokemon.trim(),
          favoriteCoachId,
          showdownUsername: showdownUsername.trim(),
          notifyPredictions,
          notifyTransactions,
        };
        setDisplayName(nextSnapshot.displayName);
        setBio(nextSnapshot.bio);
        setFavoritePokemon(nextSnapshot.favoritePokemon);
        setShowdownUsername(nextSnapshot.showdownUsername);
        setSavedSnapshot(nextSnapshot);
        setSaved(true);
        router.refresh();
      } catch {
        setError(fr.account.errors.generic);
      }
    });
  }

  const inputClass =
    "w-full rounded-xl border border-outline-subtle bg-surface-elevated px-3.5 py-2.5 text-sm text-on-background placeholder:text-on-surface-muted/60 transition-colors focus:border-on-primary-container/70 focus:outline-none focus:ring-2 focus:ring-on-primary-container/20";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wider text-on-surface-muted";
  const counterClass = "text-[11px] tabular-nums text-on-surface-muted";
  const hasCurrentCoach = coaches.some(
    (coach) => String(coach.id) === favoriteCoachId
  );
  const previewDisplayName = displayName.trim() || fr.account.defaultDisplayName;
  const previewBio = bio.trim();
  const previewFavoritePokemon = favoritePokemon.trim();
  const previewFavoriteCoach =
    favoriteCoachId === ""
      ? undefined
      : coaches.find((coach) => String(coach.id) === favoriteCoachId);

  return (
    <div className="grid lg:grid-cols-[minmax(15rem,0.72fr)_minmax(0,1.28fr)]">
      {/* Live Identity Preview Panel */}
      <div className="flex flex-col items-start gap-4 border-b border-outline-subtle bg-surface-muted/40 p-5 sm:flex-row sm:items-center sm:p-6 lg:flex-col lg:items-center lg:justify-center lg:border-b-0 lg:border-r lg:text-center">
        {userImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={userImage}
            alt={previewDisplayName}
            className="h-20 w-20 shrink-0 rounded-full border-2 border-on-primary-container/40 object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-on-primary-container/40 bg-primary-container/50 font-display text-xl font-bold text-on-primary-container"
          >
            {getInitials(previewDisplayName)}
          </div>
        )}
        <div className="min-w-0 max-w-full space-y-2">
          <div>
            <p className="truncate font-display text-lg font-bold text-on-background">
              {previewDisplayName}
            </p>
            <p className="truncate text-sm text-on-surface-muted">{userEmail}</p>
          </div>
          {previewBio && (
            <p className="whitespace-pre-line break-words text-sm text-on-surface-card">
              {previewBio}
            </p>
          )}
          {(previewFavoriteCoach || previewFavoritePokemon || favoriteCoachId !== "") && (
            <div className="flex flex-wrap gap-1.5 pt-1 lg:justify-center">
              {(previewFavoriteCoach || favoriteCoachId !== "") && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-subtle bg-surface-elevated px-2.5 py-0.5 text-xs font-semibold text-on-surface-card">
                  <Trophy
                    className="h-3.5 w-3.5 shrink-0 text-on-primary-container"
                    aria-hidden="true"
                  />
                  <span>
                    {previewFavoriteCoach
                      ? previewFavoriteCoach.name
                      : `${fr.admin.coachLabel} #${favoriteCoachId}`}
                  </span>
                </span>
              )}
              {previewFavoritePokemon && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-subtle bg-surface-elevated px-2.5 py-0.5 text-xs font-semibold text-on-surface-card">
                  <Sparkles
                    className="h-3.5 w-3.5 shrink-0 text-on-primary-container"
                    aria-hidden="true"
                  />
                  <span>{previewFavoritePokemon}</span>
                </span>
              )}
            </div>
          )}
          {(isApprovedCoach || isAdmin) && (
            <div className="flex flex-wrap gap-1.5 pt-1 lg:justify-center">
              {isApprovedCoach && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-on-primary-container/35 bg-primary-container/50 px-2.5 py-0.5 text-xs font-bold text-on-primary-container">
                  <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{fr.account.coachStatusApproved}</span>
                </span>
              )}
              {isAdmin && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-outline bg-surface-elevated px-2.5 py-0.5 text-xs font-bold text-on-background">
                  <ShieldCheck
                    className="h-3.5 w-3.5 shrink-0 text-on-primary-container"
                    aria-hidden="true"
                  />
                  <span>{fr.auth.admin}</span>
                </span>
              )}
            </div>
          )}
          <p className="pt-1 text-xs text-on-surface-muted">
            {fr.account.editHint}
          </p>
        </div>
      </div>

      {/* Editor Form */}
      <form onSubmit={handleSubmit} className="min-w-0 space-y-5 p-5 sm:p-6">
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
              name="displayName"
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
              name="favoritePokemon"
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="profile-favorite-coach" className={labelClass}>
              {fr.account.favoriteCoachLabel}
            </label>
            <select
              id="profile-favorite-coach"
              name="favoriteCoachId"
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
                  {fr.admin.coachLabel} #{favoriteCoachId}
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
              <label htmlFor="profile-showdown-username" className={labelClass}>
                {fr.account.showdownUsernameLabel}
              </label>
              <span className={counterClass}>
                {fr.account.charCount(
                  showdownUsername.length,
                  SHOWDOWN_USERNAME_MAX
                )}
              </span>
            </div>
            <input
              id="profile-showdown-username"
              name="showdownUsername"
              type="text"
              value={showdownUsername}
              onChange={(e) => {
                setShowdownUsername(e.target.value);
                clearFeedback();
              }}
              maxLength={SHOWDOWN_USERNAME_MAX}
              placeholder={fr.account.showdownUsernamePlaceholder}
              className={inputClass}
            />
            <p className="text-xs text-on-surface-muted">
              {fr.account.showdownUsernameHint}
            </p>
          </div>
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
            name="bio"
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

        <fieldset className="space-y-2.5 rounded-xl border border-outline-subtle bg-surface-elevated/50 p-4">
          <legend className={labelClass}>{fr.account.alertsTitle}</legend>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              name="notifyPredictions"
              checked={notifyPredictions}
              onChange={(e) => {
                setNotifyPredictions(e.target.checked);
                clearFeedback();
              }}
              className="mt-0.5 h-4 w-4 rounded border-outline accent-primary"
            />
            <span className="space-y-0.5 text-sm">
              <span className="block font-semibold text-on-background">
                {fr.account.notifyPredictionsLabel}
              </span>
              <span className="block text-xs text-on-surface-muted">
                {fr.account.notifyPredictionsHint}
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 border-t border-outline-subtle pt-2.5">
            <input
              type="checkbox"
              name="notifyTransactions"
              checked={notifyTransactions}
              onChange={(e) => {
                setNotifyTransactions(e.target.checked);
                clearFeedback();
              }}
              className="mt-0.5 h-4 w-4 rounded border-outline accent-primary"
            />
            <span className="space-y-0.5 text-sm">
              <span className="block font-semibold text-on-background">
                {fr.account.notifyTransactionsLabel}
              </span>
              <span className="block text-xs text-on-surface-muted">
                {fr.account.notifyTransactionsHint}
              </span>
            </span>
          </label>
        </fieldset>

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

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-outline-subtle pt-4">
          <button
            type="button"
            onClick={handleReset}
            disabled={isPending || !dirty}
            className="rounded-xl border border-outline-subtle bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-on-surface-muted transition-colors hover:border-on-primary-container/50 hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-50"
          >
            {fr.account.reset}
          </button>
          <button
            type="submit"
            disabled={isPending || !dirty}
            aria-busy={isPending}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? fr.account.saving : fr.account.save}
          </button>
        </div>
      </form>
    </div>
  );
}
