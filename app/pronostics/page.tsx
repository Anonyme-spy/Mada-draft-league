import type { Metadata } from "next";
import Link from "@/components/layout/NavigationLink";
import { Check, Trophy } from "lucide-react";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { PredictionPicker } from "@/components/predictions/PredictionPicker";
import { getSessionUser } from "@/lib/auth/session";
import { getEffectiveLeagueData } from "@/lib/league/data";
import { computePredictionLeaderboard } from "@/lib/league/prediction-leaderboard";
import {
  getPredictionState,
  sortPredictionMatches,
  summarizePredictions,
} from "@/lib/league/predictions";
import {
  listKickoffs,
  listPredictionsForMatches,
} from "@/lib/predictions/repository";
import { listAllProfileNames } from "@/lib/profiles/repository";
import { formatAntananarivoDisplay } from "@/lib/time/antananarivo";
import { fr } from "@/lib/i18n/fr";
import type { Coach } from "@/lib/sheet/schemas";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: fr.predictions.title,
  description: fr.predictions.subtitle,
};

function stateBadgeClass(state: "open" | "locked" | "played"): string {
  if (state === "open") {
    return "border-success/40 bg-success-container text-on-success-container";
  }
  if (state === "locked") {
    return "border-outline-subtle bg-surface-elevated text-on-surface-muted";
  }
  return "border-on-primary-container/35 bg-primary-container/50 text-on-primary-container";
}

export default async function PronosticsPage() {
  const data = await getEffectiveLeagueData();
  const coachMap = new Map<number, Coach>(data.coaches.map((c) => [c.id, c]));
  const matchKeys = data.matches.map((m) => m.id);

  const [user, kickoffs, predictions, profiles] = await Promise.all([
    getSessionUser(),
    listKickoffs(),
    listPredictionsForMatches(matchKeys),
    listAllProfileNames(),
  ]);

  const predictionsByMatch = new Map<string, typeof predictions>();
  for (const prediction of predictions) {
    const list = predictionsByMatch.get(prediction.matchKey) ?? [];
    list.push(prediction);
    predictionsByMatch.set(prediction.matchKey, list);
  }

  const matches = data.matches;
  const validMatches = matches.filter(
    (m) => coachMap.has(m.coachAId) && coachMap.has(m.coachBId)
  );
  const leaderboard = computePredictionLeaderboard(
    predictions,
    validMatches,
    profiles
  );
  const topLeaderboard = leaderboard.slice(0, 10);
  const userRankIndex = user
    ? leaderboard.findIndex((entry) => entry.userId === user.id)
    : -1;
  const userEntryOutsideTop =
    userRankIndex >= 10
      ? { rank: userRankIndex + 1, entry: leaderboard[userRankIndex] }
      : null;
  const orderedValidMatches = sortPredictionMatches(
    validMatches,
    data.currentWeek
  );
  const weeks = Array.from(new Set(orderedValidMatches.map((m) => m.week)));
  const now = new Date();
  let openCount = 0;
  let playedCount = 0;
  let totalPickCount = 0;
  for (const match of validMatches) {
    const state = getPredictionState(match, kickoffs.get(match.id) ?? null, now);
    if (state === "open") openCount += 1;
    if (state === "played") playedCount += 1;
    totalPickCount += (predictionsByMatch.get(match.id) ?? []).length;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-outline-subtle pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-on-background sm:text-3xl">
            {fr.predictions.title}
          </h1>
          <p className="mt-1 text-sm text-on-surface-muted">
            {fr.predictions.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/40 bg-success-container px-3 py-1 tabular-nums text-on-success-container">
            {fr.predictions.openCount(openCount)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-on-primary-container/35 bg-primary-container/50 px-3 py-1 tabular-nums text-on-primary-container">
            {fr.predictions.playedCount(playedCount)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-outline-subtle bg-surface-card px-3 py-1 tabular-nums text-on-surface-card">
            {fr.predictions.pickCount(totalPickCount)}
          </span>
        </div>
      </div>

      {weeks.length > 1 && (
        <nav
          aria-label={fr.predictions.weekNavLabel}
          className="flex flex-wrap items-center gap-2"
        >
          {weeks.map((week) => (
            <a
              key={week}
              href={`#week-${week}`}
              className="rounded-full border border-outline-subtle bg-surface-card px-3 py-1 text-xs font-semibold tabular-nums text-on-surface-card transition-colors hover:border-on-primary-container/50 hover:text-on-primary-container"
            >
              {fr.matches.weekTab(week)}
            </a>
          ))}
        </nav>
      )}

      {weeks.length === 0 && (
        <p className="text-sm text-on-surface-muted">
          {fr.predictions.noPredictions}
        </p>
      )}

      {weeks.map((week) => {
        const weekMatches = orderedValidMatches.filter((m) => m.week === week);
        return (
          <section
            key={week}
            id={`week-${week}`}
            className="scroll-mt-20 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-on-background">
              {fr.predictions.weekN(week)}
              {week === data.currentWeek && !data.isBreakWeek && (
                <span className="ml-2 inline-flex rounded-full border border-on-primary-container/35 bg-primary-container/60 px-2 py-0.5 align-middle text-[11px] font-bold text-on-primary-container">
                  {fr.predictions.currentWeekLabel}
                </span>
              )}
            </h2>

            <div className="grid gap-3 md:grid-cols-2">
              {weekMatches.map((match) => {
                const coachA = coachMap.get(match.coachAId)!;
                const coachB = coachMap.get(match.coachBId)!;
                const kickoff = kickoffs.get(match.id) ?? null;
                const state = getPredictionState(match, kickoff, now);
                const picks = predictionsByMatch.get(match.id) ?? [];
                const myPick = user
                  ? picks.find((p) => p.userId === user.id)
                  : undefined;
                const stateLabel =
                  state === "open"
                    ? fr.predictions.stateOpen
                    : state === "locked"
                      ? fr.predictions.stateLocked
                      : fr.predictions.statePlayed;

                return (
                  <article
                    key={match.id}
                    className="rounded-2xl border border-outline-subtle bg-surface-card p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${stateBadgeClass(state)}`}
                      >
                        {stateLabel}
                      </span>
                      <span className="text-xs tabular-nums text-on-surface-muted">
                        {kickoff
                          ? `${formatAntananarivoDisplay(kickoff)} · ${fr.predictions.timezone}`
                          : fr.predictions.noKickoff}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <CoachAvatar
                          id={coachA.id}
                          name={coachA.name}
                          logoUrl={coachA.logoUrl}
                          size="sm"
                        />
                        <span className="truncate text-sm font-semibold text-on-surface-card">
                          {coachA.name}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-on-surface-muted">
                        {fr.matches.vs}
                      </span>
                      <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
                        <span className="truncate text-right text-sm font-semibold text-on-surface-card">
                          {coachB.name}
                        </span>
                        <CoachAvatar
                          id={coachB.id}
                          name={coachB.name}
                          logoUrl={coachB.logoUrl}
                          size="sm"
                        />
                      </div>
                    </div>

                    {state === "played" && (
                      <div className="mt-4 space-y-2 border-t border-outline-subtle pt-3 text-sm">
                        <p className="font-mono text-base font-bold tabular-nums text-on-background">
                          {match.scoreA ?? "-"} - {match.scoreB ?? "-"}
                        </p>
                        {(() => {
                          const summary = summarizePredictions(
                            match,
                            picks.map((p) => p.pickCoachId)
                          );
                          const winner =
                            summary.winnerCoachId !== null
                              ? coachMap.get(summary.winnerCoachId)
                              : undefined;
                          if (summary.total === 0) {
                            return (
                              <p className="text-on-surface-muted">
                                {fr.predictions.noPredictions}
                              </p>
                            );
                          }
                          if (
                            !winner ||
                            summary.winnerPercent === null ||
                            !Number.isFinite(summary.winnerPercent)
                          ) {
                            return (
                              <p className="text-on-surface-muted">
                                {fr.predictions.noResult}
                              </p>
                            );
                          }
                          const barWidth = Math.max(
                            0,
                            Math.min(100, Math.round(summary.winnerPercent))
                          );
                          return (
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-on-surface-card">
                                  {fr.predictions.winner} :{" "}
                                  <span className="font-semibold text-on-background">
                                    {winner.name}
                                  </span>
                                </p>
                                <p className="font-mono text-xs tabular-nums text-on-surface-muted">
                                  {fr.predictions.percentText(
                                    summary.winnerPercent,
                                    summary.correct,
                                    summary.total
                                  )}
                                </p>
                              </div>
                              <div
                                role="progressbar"
                                aria-valuenow={barWidth}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={fr.predictions.percentText(
                                  summary.winnerPercent,
                                  summary.correct,
                                  summary.total
                                )}
                                className="h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated"
                              >
                                <div
                                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                                  style={{ width: `${barWidth}%` }}
                                />
                              </div>
                            </div>
                          );
                        })()}
                        {user && (
                          <p className="text-xs text-on-surface-muted">
                            {fr.predictions.yourPick} :{" "}
                            <span className="font-medium text-on-surface-card">
                              {myPick
                                ? (coachMap.get(myPick.pickCoachId)?.name ??
                                  `#${myPick.pickCoachId}`)
                                : fr.predictions.noPick}
                            </span>
                          </p>
                        )}
                      </div>
                    )}

                    {state === "open" && user && (
                      <div className="mt-4 border-t border-outline-subtle pt-3">
                        <PredictionPicker
                          matchKey={match.id}
                          coachA={{ id: coachA.id, name: coachA.name }}
                          coachB={{ id: coachB.id, name: coachB.name }}
                          selectedPickId={myPick?.pickCoachId ?? null}
                        />
                      </div>
                    )}

                    {state === "open" && !user && (
                      <div className="mt-4 space-y-2 border-t border-outline-subtle pt-3">
                        <div className="grid grid-cols-2 gap-2 opacity-60">
                          <span className="rounded-xl border border-outline-subtle bg-surface-elevated px-3 py-2 text-center text-sm font-semibold text-on-surface-muted">
                            {coachA.name}
                          </span>
                          <span className="rounded-xl border border-outline-subtle bg-surface-elevated px-3 py-2 text-center text-sm font-semibold text-on-surface-muted">
                            {coachB.name}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-muted">
                          {fr.predictions.loginRequired}{" "}
                          <Link
                            href="/connexion?redirectTo=/pronostics"
                            className="font-semibold text-on-primary-container underline-offset-4 hover:underline"
                          >
                            {fr.predictions.loginCta}
                          </Link>
                        </p>
                      </div>
                    )}

                    {state === "locked" && (
                      <div className="mt-4 space-y-2 border-t border-outline-subtle pt-3">
                        <div className="grid grid-cols-2 gap-2">
                          {[coachA, coachB].map((coach) => {
                            const active = myPick?.pickCoachId === coach.id;
                            return (
                              <span
                                key={coach.id}
                                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-center text-sm font-semibold ${
                                  active
                                    ? "border-on-primary-container/60 bg-primary/25 text-on-primary-container"
                                    : "border-outline-subtle bg-surface-elevated text-on-surface-muted"
                                }`}
                              >
                                {active && (
                                  <Check
                                    className="h-3.5 w-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="truncate">{coach.name}</span>
                              </span>
                            );
                          })}
                        </div>
                        {user && (
                          <p className="text-xs text-on-surface-muted">
                            {fr.predictions.yourPick} :{" "}
                            <span className="font-medium text-on-surface-card">
                              {myPick
                                ? (coachMap.get(myPick.pickCoachId)?.name ??
                                  `#${myPick.pickCoachId}`)
                                : fr.predictions.noPick}
                            </span>
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Classement pronos */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-on-background">
              Classement pronos
            </h2>
          </div>
          {leaderboard.length > 0 && (
            <span className="text-xs font-medium text-on-surface-muted tabular-nums">
              {leaderboard.length} participant{leaderboard.length > 1 ? "s" : ""}
            </span>
          )}
        </div>

        {leaderboard.length === 0 ? (
          <div className="rounded-2xl border border-outline-subtle bg-surface-card px-4 py-4 text-sm text-on-surface-muted">
            Aucun pronostic évalué sur un match terminé pour le moment.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-outline-subtle bg-surface-muted/80 text-[11px] font-semibold uppercase tracking-wider text-on-surface-muted">
                    <th className="w-12 px-3 py-2.5 text-center">#</th>
                    <th className="px-3 py-2.5">Pronostiqueur</th>
                    <th className="px-3 py-2.5 text-right">Points</th>
                    <th className="px-3 py-2.5 text-right">Pronos</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-subtle/70">
                  {topLeaderboard.map((entry, index) => {
                    const isCurrentUser = Boolean(user && entry.userId === user.id);
                    return (
                      <tr
                        key={entry.userId}
                        className={
                          isCurrentUser
                            ? "bg-primary-container/35"
                            : "hover:bg-surface-elevated/40"
                        }
                      >
                        <td className="px-3 py-2.5 text-center font-mono text-xs font-bold tabular-nums text-primary">
                          {index + 1}
                        </td>
                        <td className="px-3 py-2.5 font-medium text-on-surface">
                          <span className="inline-flex items-center gap-2">
                            <span>{entry.displayName}</span>
                            {isCurrentUser && (
                              <span className="rounded-full border border-on-primary-container/35 bg-primary-container/60 px-2 py-0.5 text-[10px] font-bold text-on-primary-container">
                                Vous
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs font-bold tabular-nums text-primary sm:text-sm">
                          {entry.points}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-on-surface-muted">
                          {entry.total}
                        </td>
                      </tr>
                    );
                  })}
                  {userEntryOutsideTop && (
                    <tr className="border-t-2 border-outline bg-primary-container/35">
                      <td className="px-3 py-2.5 text-center font-mono text-xs font-bold tabular-nums text-primary">
                        {userEntryOutsideTop.rank}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-on-surface">
                        <span className="inline-flex items-center gap-2">
                          <span>{userEntryOutsideTop.entry.displayName}</span>
                          <span className="rounded-full border border-on-primary-container/35 bg-primary-container/60 px-2 py-0.5 text-[10px] font-bold text-on-primary-container">
                            Vous
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs font-bold tabular-nums text-primary sm:text-sm">
                        {userEntryOutsideTop.entry.points}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-on-surface-muted">
                        {userEntryOutsideTop.entry.total}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}