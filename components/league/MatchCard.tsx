import Link from "next/link";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { fr } from "@/lib/i18n/fr";
import type { Coach, Match } from "@/lib/sheet/schemas";

export function MatchCard({
  match,
  coachA,
  coachB,
}: {
  match: Match;
  coachA?: Coach;
  coachB?: Coach;
}) {
  if (!coachA || !coachB) return null;

  const isPlayed =
    match.status === "played" &&
    match.scoreA !== undefined &&
    match.scoreB !== undefined;
  const aWon = isPlayed && (match.scoreA ?? 0) > (match.scoreB ?? 0);
  const bWon = isPlayed && (match.scoreB ?? 0) > (match.scoreA ?? 0);

  return (
    <Link
      href={`/matchs/${match.week}/${match.id}`}
      className="card-interactive block rounded-2xl border border-outline-subtle bg-surface-card p-4"
    >
      <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-on-surface-muted">
        <span>{fr.standings.weekN(match.week)}</span>
        <span
          className={`rounded-full px-2 py-0.5 ${
            isPlayed
              ? "bg-success-container text-on-success-container"
              : "bg-surface-elevated text-on-surface-muted"
          }`}
        >
          {isPlayed ? fr.matches.played : fr.matches.scheduled}
        </span>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3">
        {/* Coach A */}
        <div className="flex min-w-0 items-center gap-2.5">
          <CoachAvatar id={coachA.id} name={coachA.name} logoUrl={coachA.logoUrl} size="md" />
          <div className="min-w-0">
            <p
              className={`truncate font-display text-sm font-bold ${
                aWon ? "text-primary" : "text-on-surface"
              }`}
            >
              {coachA.teamName}
            </p>
            <p className="truncate text-xs text-on-surface-muted">{coachA.name}</p>
          </div>
        </div>

        {/* Center Score / VS */}
        <div className="flex items-center justify-center rounded-xl border border-outline-subtle bg-surface-muted px-3 py-1.5 font-mono text-sm font-bold tabular-nums">
          {isPlayed ? (
            <span>
              <span className={aWon ? "text-primary" : "text-on-surface-muted"}>
                {match.scoreA}
              </span>
              <span className="mx-1.5 text-on-surface-muted">-</span>
              <span className={bWon ? "text-primary" : "text-on-surface-muted"}>
                {match.scoreB}
              </span>
            </span>
          ) : (
            <span className="text-xs tracking-widest text-secondary">{fr.matches.vs}</span>
          )}
        </div>

        {/* Coach B */}
        <div className="flex min-w-0 flex-row-reverse items-center gap-2.5 text-right">
          <CoachAvatar id={coachB.id} name={coachB.name} logoUrl={coachB.logoUrl} size="md" />
          <div className="min-w-0">
            <p
              className={`truncate font-display text-sm font-bold ${
                bWon ? "text-primary" : "text-on-surface"
              }`}
            >
              {coachB.teamName}
            </p>
            <p className="truncate text-xs text-on-surface-muted">{coachB.name}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
