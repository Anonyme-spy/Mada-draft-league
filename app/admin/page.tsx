import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CoachLinkActionButtons } from "@/components/admin/CoachLinkActionButtons";
import { KickoffEditor } from "@/components/admin/KickoffEditor";
import { RefreshDataButton } from "@/components/admin/RefreshDataButton";
import { getSessionUser } from "@/lib/auth/session";
import { isAdminEmail } from "@/lib/admin/emails";
import { getLeagueData } from "@/lib/league/data";
import { listKickoffs } from "@/lib/predictions/repository";
import { listCoachLinksForAdmin } from "@/lib/coach-links/repository";
import {
  formatAntananarivoDisplay,
  formatAntananarivoInput,
} from "@/lib/time/antananarivo";
import { fr } from "@/lib/i18n/fr";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: fr.admin.title,
  description: fr.admin.subtitle,
};

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/connexion?redirectTo=/admin");
  }

  if (!isAdminEmail(user.email, process.env.ADMIN_EMAILS)) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="rounded-2xl border border-error/40 bg-error-container p-6 text-center">
          <h1 className="font-display text-xl font-bold text-on-error-container">
            {fr.admin.title}
          </h1>
          <p className="mt-2 text-sm text-on-error-container">
            {fr.admin.accessDenied}
          </p>
        </div>
      </div>
    );
  }

  const [data, kickoffs, links] = await Promise.all([
    getLeagueData(),
    listKickoffs(),
    listCoachLinksForAdmin(),
  ]);

  const coachMap = new Map(data.coaches.map((c) => [c.id, c]));
  const scheduledMatches = data.matches
    .filter((m) => m.status === "scheduled")
    .sort((a, b) => a.week - b.week || a.id.localeCompare(b.id));

  const pendingLinks = links.filter((l) => l.status === "pending");
  const approvedLinks = links.filter((l) => l.status === "approved");

  function renderLinkIdentity(link: (typeof links)[number]) {
    const coach = coachMap.get(link.coachId);
    return (
      <div className="space-y-1 text-sm">
        <p className="font-semibold text-on-background">
          {link.profileDisplayName || link.userName || "—"}
        </p>
        {link.userEmail && (
          <p className="text-xs text-on-surface-muted">{link.userEmail}</p>
        )}
        <p className="text-xs text-on-surface-muted">
          {fr.admin.discordIdLabel}: {link.discordAccountId ?? "—"}
        </p>
        <p className="text-xs text-on-surface-card">
          {fr.admin.coachLabel}:{" "}
          {coach ? `${coach.name} — ${coach.teamName}` : `#${link.coachId}`}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
          {fr.admin.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">
          {fr.admin.subtitle}
        </p>
      </div>

      {/* Rafraîchir les données */}
      <section className="rounded-2xl border border-outline-subtle bg-surface-card p-6">
        <h2 className="font-display text-lg font-bold text-on-background">
          {fr.admin.refreshTitle}
        </h2>
        <div className="mt-3">
          <RefreshDataButton />
        </div>
      </section>

      {/* Horaires des matchs */}
      <section className="space-y-3">
        <div>
          <h2 className="font-display text-lg font-bold text-on-background">
            {fr.admin.kickoffsTitle}
          </h2>
          <p className="text-xs text-on-surface-muted">
            {fr.admin.kickoffTimezone}
          </p>
        </div>

        {scheduledMatches.length === 0 ? (
          <p className="text-sm text-on-surface-muted">
            {fr.admin.noScheduledMatches}
          </p>
        ) : (
          <div className="space-y-3">
            {scheduledMatches.map((match) => {
              const coachA = coachMap.get(match.coachAId);
              const coachB = coachMap.get(match.coachBId);
              const kickoff = kickoffs.get(match.id) ?? null;
              return (
                <div
                  key={match.id}
                  className="rounded-2xl border border-outline-subtle bg-surface-card p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
                        {fr.predictions.weekN(match.week)}
                      </p>
                      <p className="text-sm font-semibold text-on-surface-card">
                        {coachA?.name ?? `#${match.coachAId}`} vs{" "}
                        {coachB?.name ?? `#${match.coachBId}`}
                      </p>
                    </div>
                    <p className="text-xs text-on-surface-muted">
                      {kickoff
                        ? formatAntananarivoDisplay(kickoff)
                        : fr.predictions.noKickoff}
                    </p>
                  </div>
                  <div className="mt-3">
                    <KickoffEditor
                      matchKey={match.id}
                      initialLocalValue={
                        kickoff ? formatAntananarivoInput(kickoff) : ""
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Demandes en attente */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-on-background">
          {fr.admin.pendingLinksTitle}
        </h2>
        {pendingLinks.length === 0 ? (
          <p className="text-sm text-on-surface-muted">
            {fr.admin.noPendingLinks}
          </p>
        ) : (
          <div className="space-y-3">
            {pendingLinks.map((link) => (
              <div
                key={link.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-outline-subtle bg-surface-card p-4"
              >
                {renderLinkIdentity(link)}
                <CoachLinkActionButtons linkId={link.id} mode="pending" />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Liens approuvés */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-on-background">
          {fr.admin.approvedLinksTitle}
        </h2>
        {approvedLinks.length === 0 ? (
          <p className="text-sm text-on-surface-muted">
            {fr.admin.noApprovedLinks}
          </p>
        ) : (
          <div className="space-y-3">
            {approvedLinks.map((link) => (
              <div
                key={link.id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-outline-subtle bg-surface-card p-4"
              >
                {renderLinkIdentity(link)}
                <CoachLinkActionButtons linkId={link.id} mode="approved" />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}