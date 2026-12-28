import type { Metadata } from "next";
import Link from "@/components/layout/NavigationLink";
import { redirect } from "next/navigation";
import { AlertCircle, Award, CheckCircle2, Clock, ShieldCheck } from "lucide-react";
import { SocialAuthButton } from "@/components/auth/SocialAuthButton";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { CoachLinkRequestForm } from "@/components/profile/CoachLinkRequestForm";
import { ProfileForm } from "@/components/profile/ProfileForm";
import {
  getSessionUser,
  getLinkedDiscordAccountId,
  isAdminSessionUser,
} from "@/lib/auth/session";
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

  const isAdmin = isAdminSessionUser(user);

  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));
  const approved = links.find((l) => l.status === "approved");
  const pending = links.find((l) => l.status === "pending");
  const rejected = links.find((l) => l.status === "rejected");

  const approvedCoach = approved
    ? (coachMap.get(approved.coachId) ?? {
        id: approved.coachId,
        name: `${fr.admin.coachLabel} #${approved.coachId}`,
        teamName: "",
      })
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-on-background sm:text-3xl">
            {fr.account.title}
          </h1>
          <p className="mt-1 text-sm text-on-surface-muted">
            {fr.account.subtitle}
          </p>
        </div>
        {isAdmin && (
          <Link
            href="/admin"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-on-primary-container/40 bg-primary-container/50 px-4 py-2.5 text-sm font-bold text-on-primary-container transition-colors hover:bg-primary-container"
          >
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{fr.account.openAdmin}</span>
          </Link>
        )}
      </div>

      {/* Profil */}
      <section className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
        <div className="surface-card-header px-5 py-4 sm:px-6">
          <h2 className="font-display text-lg font-bold text-on-background">
            {fr.account.profileTitle}
          </h2>
          <p className="mt-0.5 text-sm text-on-surface-muted">
            {fr.account.profileHint}
          </p>
        </div>

        <ProfileForm
          initialDisplayName={profile.displayName}
          initialBio={profile.bio ?? ""}
          initialFavoritePokemon={profile.favoritePokemon ?? ""}
          initialFavoriteCoachId={profile.favoriteCoachId}
          initialShowdownUsername={profile.showdownUsername ?? ""}
          initialNotifyPredictions={profile.notifyPredictions}
          initialNotifyTransactions={profile.notifyTransactions}
          coaches={data.coaches.map((c) => ({
            id: c.id,
            name: c.name,
            teamName: c.teamName,
          }))}
          userEmail={user.email}
          userImage={user.image ?? null}
          isApprovedCoach={Boolean(approvedCoach)}
          isAdmin={isAdmin}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Compte */}
        <section className="flex flex-col rounded-2xl border border-outline-subtle bg-surface-card p-6">
          <h2 className="font-display text-lg font-bold text-on-background">
            {fr.account.accountTitle}
          </h2>

          <div className="mt-4 flex-1 space-y-4 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
                {fr.account.emailLabel}
              </p>
              <p className="mt-1 font-medium text-on-background">{user.email}</p>
            </div>

            <div className="border-t border-outline-subtle pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
                {fr.account.discordLabel}
              </p>
              {discordAccountId ? (
                <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-success/40 bg-success-container px-2.5 py-1 text-xs font-semibold text-on-success-container">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{fr.account.discordLinked}</span>
                </p>
              ) : (
                <div className="mt-2 space-y-2.5">
                  <p className="text-on-surface-muted">
                    {fr.account.discordNotLinked}
                  </p>
                  <SocialAuthButton provider="discord" mode="link" />
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-outline-subtle pt-4">
            <SignOutButton />
          </div>
        </section>

        {/* Statut coach */}
        <section className="flex flex-col rounded-2xl border border-outline-subtle bg-surface-card p-6">
          <h2 className="font-display text-lg font-bold text-on-background">
            {fr.account.coachTitle}
          </h2>

          {approved && approvedCoach ? (
            <div className="mt-4 space-y-3 text-sm">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-on-primary-container/35 bg-primary-container/50 px-3 py-1 text-xs font-bold text-on-primary-container">
                <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fr.account.coachStatusApproved}</span>
              </p>
              <p className="font-semibold text-on-background">
                {approvedCoach.name}
                {approvedCoach.teamName ? ` — ${approvedCoach.teamName}` : ""}
              </p>
              <p className="text-on-surface-muted">
                {fr.account.approvedMessage}
              </p>
            </div>
          ) : pending ? (
            <div className="mt-4 space-y-3 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-outline bg-surface-elevated px-3 py-1 text-xs font-semibold text-on-surface-card">
                <Clock
                  className="h-3.5 w-3.5 shrink-0 text-on-primary-container"
                  aria-hidden="true"
                />
                <span>{fr.account.coachStatusPending}</span>
              </span>
              <p className="text-on-surface-card">
                {fr.account.coachRequestedCoach} :{" "}
                <span className="font-semibold text-on-background">
                  {coachMap.get(pending.coachId)?.name ??
                    `${fr.admin.coachLabel} #${pending.coachId}`}
                </span>
              </p>
              <p className="text-on-surface-muted">
                {fr.account.pendingMessage}
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3 text-sm">
              {rejected && (
                <p className="inline-flex items-start gap-2 rounded-xl border border-error/40 bg-error-container px-3.5 py-2.5 text-sm text-on-error-container">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{fr.account.rejectedMessage}</span>
                </p>
              )}
              {!discordAccountId ? (
                <p className="text-on-surface-muted">
                  {fr.account.discordRequired}
                </p>
              ) : (
                <div className="space-y-3">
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
    </div>
  );
}
