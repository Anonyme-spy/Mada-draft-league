import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DiscordButton } from "@/components/auth/DiscordButton";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { CoachLinkRequestForm } from "@/components/profile/CoachLinkRequestForm";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { getSessionUser, getLinkedDiscordAccountId } from "@/lib/auth/session";
import { sanitizeRedirectTo } from "@/lib/auth/redirect";
import { getLeagueData } from "@/lib/league/data";
import { getOrCreateProfile } from "@/lib/profiles/repository";
import { listCoachLinksForUser } from "@/lib/coach-links/repository";
import { fr } from "@/lib/i18n/fr";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: fr.account.title,
  description: fr.account.subtitle,
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default async function ComptePage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/connexion?redirectTo=/compte");
  }

  const { redirectTo: rawRedirectTo } = await searchParams;
  if (rawRedirectTo) {
    const target = sanitizeRedirectTo(rawRedirectTo, "/compte");
    if (target !== "/compte") {
      redirect(target);
    }
  }

  const defaultDisplayName =
    (user.name || user.email || fr.account.defaultDisplayName)
      .trim()
      .slice(0, 40) || fr.account.defaultDisplayName;

  const [profile, discordAccountId, links, data] = await Promise.all([
    getOrCreateProfile(user.id, defaultDisplayName),
    getLinkedDiscordAccountId(),
    listCoachLinksForUser(user.id),
    getLeagueData(),
  ]);

  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));
  const approved = links.find((l) => l.status === "approved");
  const pending = links.find((l) => l.status === "pending");
  const rejected = links.find((l) => l.status === "rejected");

  const approvedCoach = approved ? coachMap.get(approved.coachId) ?? { id: approved.coachId, name: `Coach #${approved.coachId}`, teamName: "" } : undefined;
  const favoriteCoach =
    profile.favoriteCoachId === null
      ? undefined
      : coachMap.get(profile.favoriteCoachId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
          {fr.account.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">
          {fr.account.subtitle}
        </p>
      </div>

      {/* Profil */}
      <section className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
        <div className="border-b border-outline-subtle bg-surface-muted/60 px-5 py-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
            {fr.account.profileTitle}
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-on-background">
            {profile.displayName}
          </h2>
          <p className="mt-1 text-sm text-on-surface-muted">
            {fr.account.profileHint}
          </p>
        </div>

        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(12rem,0.6fr)_minmax(0,1.4fr)]">
          <div className="flex items-start gap-4 rounded-xl border border-outline-subtle bg-surface-elevated/60 p-4 lg:flex-col lg:items-center lg:justify-center lg:text-center">
            {user.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.image}
                alt={profile.displayName}
                className="h-20 w-20 shrink-0 rounded-full border border-outline-subtle object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/15 font-display text-xl font-bold text-primary"
              >
                {getInitials(profile.displayName)}
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-on-surface-card">
                {user.email}
              </p>
              <p className="mt-1 text-xs text-on-surface-muted">
                {fr.account.editHint}
              </p>
              {profile.bio && (
                <p className="mt-2 whitespace-pre-line text-sm text-on-surface-card">
                  {profile.bio}
                </p>
              )}
              {(favoriteCoach || profile.favoritePokemon) && (
                <div className="mt-3 flex flex-wrap gap-1.5 lg:justify-center">
                  {favoriteCoach && (
                    <span className="inline-flex rounded-full border border-outline-subtle bg-surface-card px-2.5 py-0.5 text-xs font-semibold text-on-surface-card">
                      {fr.account.favoriteCoachBadge} : {favoriteCoach.name}
                    </span>
                  )}
                  {profile.favoritePokemon && (
                    <span className="inline-flex rounded-full border border-outline-subtle bg-surface-card px-2.5 py-0.5 text-xs font-semibold text-on-surface-card">
                      {fr.account.favoritePokemonBadge} :{" "}
                      {profile.favoritePokemon}
                    </span>
                  )}
                </div>
              )}
              {approvedCoach && (
                <span className="mt-3 inline-flex rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-bold text-primary">
                  {fr.account.coachStatusApproved}
                </span>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <ProfileForm
              initialDisplayName={profile.displayName}
              initialBio={profile.bio ?? ""}
              initialFavoritePokemon={profile.favoritePokemon ?? ""}
              initialFavoriteCoachId={profile.favoriteCoachId}
              coaches={data.coaches.map((c) => ({
                id: c.id,
                name: c.name,
                teamName: c.teamName,
              }))}
            />
          </div>
        </div>
      </section>

      {/* Compte */}
      <section className="rounded-2xl border border-outline-subtle bg-surface-card p-6">
        <h2 className="font-display text-lg font-bold text-on-background">
          {fr.account.accountTitle}
        </h2>

        <div className="mt-4 space-y-3 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
              {fr.account.emailLabel}
            </p>
            <p className="mt-0.5 text-on-background">{user.email}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
              Discord
            </p>
            {discordAccountId ? (
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-on-success-container">
                <span className="inline-block h-2 w-2 rounded-full bg-success" />
                {fr.account.discordLinked}
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                <p className="text-on-surface-muted">
                  {fr.account.discordNotLinked}
                </p>
                <DiscordButton mode="link" />
              </div>
            )}
          </div>
        </div>

        <div className="mt-5">
          <SignOutButton />
        </div>
      </section>

      {/* Statut coach */}
      <section className="rounded-2xl border border-outline-subtle bg-surface-card p-6">
        <h2 className="font-display text-lg font-bold text-on-background">
          {fr.account.coachTitle}
        </h2>

        {approved && approvedCoach ? (
          <div className="mt-4 space-y-2 text-sm">
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary">
              {fr.account.coachStatusApproved}
            </p>
            <p className="text-on-surface-card">
              {approvedCoach.name} — {approvedCoach.teamName}
            </p>
            <p className="text-on-surface-muted">{fr.account.approvedMessage}</p>
          </div>
        ) : pending ? (
          <div className="mt-4 space-y-2 text-sm">
            <p className="text-on-surface-card">
              {fr.account.coachRequestedCoach} :{" "}
              {coachMap.get(pending.coachId)?.name ?? `#${pending.coachId}`}{" "}
              <span className="text-on-surface-muted">
                ({fr.account.coachStatusPending})
              </span>
            </p>
            <p className="text-on-surface-muted">{fr.account.pendingMessage}</p>
          </div>
        ) : (
          <div className="mt-4 space-y-3 text-sm">
            {rejected && (
              <p className="text-on-surface-muted">
                {fr.account.rejectedMessage}
              </p>
            )}
            {!discordAccountId ? (
              <p className="text-on-surface-muted">
                {fr.account.discordRequired}
              </p>
            ) : (
              <div className="space-y-2">
                <h3 className="font-semibold text-on-surface-card">
                  {fr.account.coachRequestTitle}
                </h3>
                <CoachLinkRequestForm
                  coaches={data.coaches.map((c) => ({
                    id: c.id,
                    name: c.name,
                    teamName: c.teamName,
                  }))}
                />
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
