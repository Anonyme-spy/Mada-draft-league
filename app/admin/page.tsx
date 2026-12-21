import type { Metadata } from "next";
import { forbidden, redirect } from "next/navigation";
import { CalendarClock, CheckCircle2, Clock } from "lucide-react";
import { CoachLinkActionButtons } from "@/components/admin/CoachLinkActionButtons";
import { KickoffEditor } from "@/components/admin/KickoffEditor";
import { RefreshDataButton } from "@/components/admin/RefreshDataButton";
import { getSessionUser, isAdminSessionUser } from "@/lib/auth/session";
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

  if (!isAdminSessionUser(user)) {
    forbidden();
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
    const isApproved = link.status === "approved";
    return (
      <div className="min-w-0 space-y-1.5 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold text-on-background">
            {link.profileDisplayName || link.userName || "—"}
          </p>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
              isApproved
                ? "border-success/40 bg-success-container text-on-success-container"
                : "border-on-primary-container/35 bg-primary-container/50 text-on-primary-container"
            }`}
          >
            {isApproved ? (
              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isApproved
                ? fr.account.coachStatusApproved
                : fr.account.coachStatusPending}
            </span>
          </span>
        </div>
        {link.userEmail && (
          <p className="text-xs text-on-surface-muted">{link.userEmail}</p>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <p className="text-on-surface-muted">
            {fr.admin.discordIdLabel} :{" "}
            <span className="font-mono tabular-nums text-on-surface-card">
              {link.discordAccountId ?? "—"}
            </span>
          </p>
          <p className="text-on-surface-muted">
            {fr.admin.coachLabel} :{" "}
            <span className="font-medium text-on-surface-card">
              {coach ? `${coach.name} — ${coach.teamName}` : `#${link.coachId}`}
            </span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header + Refresh */}
      <div className="flex flex-col gap-4 border-b border-outline-subtle pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-on-background sm:text-3xl">
            {fr.admin.title}
          </h1>
          <p className="mt-1 text-sm text-on-surface-muted">
            {fr.admin.subtitle}
          </p>
        </div>
        <div className="shrink-0">
          <RefreshDataButton />
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-outline-subtle bg-surface-card px-4 py-3.5">
          <div className="flex items-center gap-2.5 text-sm font-medium text-on-surface-card">
            <CalendarClock
              className="h-4 w-4 shrink-0 text-on-primary-container"
              aria-hidden="true"
            />
            <span>{fr.admin.stats.scheduled}</span>
          </div>
          <span className="font-mono text-xl font-bold tabular-nums text-on-background">
            {scheduledMatches.length}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-outline-subtle bg-surface-card px-4 py-3.5">
          <div className="flex items-center gap-2.5 text-sm font-medium text-on-surface-card">
            <Clock
              className="h-4 w-4 shrink-0 text-on-primary-container"
              aria-hidden="true"
            />
            <span>{fr.admin.stats.pending}</span>
          </div>
          <span className="font-mono text-xl font-bold tabular-nums text-on-background">
            {pendingLinks.length}
          </span>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-outline-subtle bg-surface-card px-4 py-3.5">
          <div className="flex items-center gap-2.5 text-sm font-medium text-on-surface-card">
            <CheckCircle2
              className="h-4 w-4 shrink-0 text-on-success-container"
              aria-hidden="true"
            />
            <span>{fr.admin.stats.approved}</span>
          </div>
          <span className="font-mono text-xl font-bold tabular-nums text-on-background">
            {approvedLinks.length}
          </span>
        </div>
      </div>

      {/* Horaires des matchs */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-on-background">
            {fr.admin.kickoffsTitle}
          </h2>
          <p className="text-xs text-on-surface-muted">
            {fr.admin.kickoffTimezone}
          </p>
        </div>

        {scheduledMatches.length === 0 ? (
          <p className="rounded-2xl border border-outline-subtle bg-surface-card px-4 py-5 text-sm text-on-surface-muted">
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-outline-subtle bg-surface-elevated px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-on-surface-card">
                        {fr.predictions.weekN(match.week)}
                      </span>
                      <p className="text-sm font-semibold text-on-background">
                        {coachA?.name ?? `#${match.coachAId}`}{" "}
                        <span className="font-normal text-on-surface-muted">
                          {fr.matches.vs}
                        </span>{" "}
                        {coachB?.name ?? `#${match.coachBId}`}
                      </p>
                    </div>
                    <p className="text-xs tabular-nums text-on-surface-muted">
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
          <p className="rounded-2xl border border-outline-subtle bg-surface-card px-4 py-5 text-sm text-on-surface-muted">
            {fr.admin.noPendingLinks}
          </p>
        ) : (
          <div className="space-y-3">
            {pendingLinks.map((link) => (
              <div
                key={link.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-outline-subtle bg-surface-card p-4"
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
          <p className="rounded-2xl border border-outline-subtle bg-surface-card px-4 py-5 text-sm text-on-surface-muted">
            {fr.admin.noApprovedLinks}
          </p>
        ) : (
          <div className="space-y-3">
            {approvedLinks.map((link) => (
              <div
                key={link.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-outline-subtle bg-surface-card p-4"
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