import type { Metadata } from "next";
import Link from "next/link";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { PredictionPicker } from "@/components/predictions/PredictionPicker";
import { getSessionUser } from "@/lib/auth/session";
import { getLeagueData } from "@/lib/league/data";
import {
  getPredictionState,
  summarizePredictions,
} from "@/lib/league/predictions";
import {
  listKickoffs,
  listPredictionsForMatches,
} from "@/lib/predictions/repository";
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
  return "border-primary/40 bg-primary/15 text-primary";
}

export default async function PronosticsPage() {
  const data = await getLeagueData();
  const coachMap = new Map<number, Coach>(data.coaches.map((c) => [c.id, c]));
  const matchKeys = data.matches.map((m) => m.id);

  const [user, kickoffs, predictions] = await Promise.all([
    getSessionUser(),
    listKickoffs(),
    listPredictionsForMatches(matchKeys),
  ]);

  const predictionsByMatch = new Map<string, typeof predictions>();
  for (const prediction of predictions) {
    const list = predictionsByMatch.get(prediction.matchKey) ?? [];
    list.push(prediction);
    predictionsByMatch.set(prediction.matchKey, list);
  }

  const validMatches = data.matches.filter(
    (m) => coachMap.has(m.coachAId) && coachMap.has(m.coachBId)
  );
  const weeks = Array.from(new Set(validMatches.map((m) => m.week))).sort(
    (a, b) => a - b
  );
  const now = new Date();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
          {fr.predictions.title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">
          {fr.predictions.subtitle}
        </p>
      </div>

      {weeks.length === 0 && (
        <p className="text-sm text-on-surface-muted">
          {fr.predictions.noPredictions}
        </p>
      )}

      {weeks.map((week) => {
        const weekMatches = validMatches.filter((m) => m.week === week);
        return (
          <section key={week} className="space-y-3">
            <h2 className="font-display text-lg font-bold text-on-background">
              {fr.predictions.weekN(week)}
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
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${stateBadgeClass(state)}`}
                      >
                        {stateLabel}
                      </span>
                      <span className="text-xs text-on-surface-muted">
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
                        <p className="font-display text-base font-bold text-on-background">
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
                            summary.winnerPercent === null
                          ) {
                            return (
                              <p className="text-on-surface-muted">
                                {fr.predictions.noResult}
                              </p>
                            );
                          }
                          return (
                            <div className="space-y-1">
                              <p className="text-on-surface-card">
                                {fr.predictions.winner}:{" "}
                                <span className="font-semibold">
                                  {winner.name}
                                </span>
                              </p>
                              <p className="text-on-surface-muted">
                                {fr.predictions.percentText(
                                  summary.winnerPercent,
                                  summary.correct,
                                  summary.total
                                )}
                              </p>
                            </div>
                          );
                        })()}
                        {user && (
                          <p className="text-xs text-on-surface-muted">
                            {fr.predictions.yourPick}:{" "}
                            {myPick
                              ? (coachMap.get(myPick.pickCoachId)?.name ??
                                `#${myPick.pickCoachId}`)
                              : fr.predictions.noPick}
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
                            className="font-semibold text-primary hover:underline"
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
                                className={`rounded-xl border px-3 py-2 text-center text-sm font-semibold ${
                                  active
                                    ? "border-primary bg-primary/20 text-primary"
                                    : "border-outline-subtle bg-surface-elevated text-on-surface-muted"
                                }`}
                              >
                                {coach.name}
                              </span>
                            );
                          })}
                        </div>
                        {user && (
                          <p className="text-xs text-on-surface-muted">
                            {fr.predictions.yourPick}:{" "}
                            {myPick
                              ? (coachMap.get(myPick.pickCoachId)?.name ??
                                `#${myPick.pickCoachId}`)
                              : fr.predictions.noPick}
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
    </div>
  );
}