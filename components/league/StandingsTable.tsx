import Link from "@/components/layout/NavigationLink";
import { CoachAvatar } from "@/components/league/CoachAvatar";
import { fr } from "@/lib/i18n/fr";
import type { Coach, StandingRow } from "@/lib/sheet/schemas";

function formatDiff(diff: number): string {
  if (diff > 0) return `+${diff}`;
  return String(diff);
}

function RankBadge({ rank }: { rank: number }) {
  const style =
    rank === 1
      ? "bg-primary text-on-primary"
      : rank === 2
        ? "bg-surface-elevated text-on-surface border border-outline"
        : rank === 3
          ? "bg-surface-elevated text-on-surface border border-outline"
          : "bg-surface-elevated text-on-surface-muted";

  return (
    <span
      className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums ${style}`}
    >
      {rank}
    </span>
  );
}

function StreakBadge({ streak }: { streak: string }) {
  const isWin = streak.startsWith("W") && streak !== "W0";
  const isLoss = streak.startsWith("L");
  const cls = isWin
    ? "bg-success-container text-on-success-container"
    : isLoss
      ? "bg-error-container text-on-error-container"
      : "bg-surface-elevated text-on-surface-muted";

  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${cls}`}>
      {streak}
    </span>
  );
}

export function StandingsTable({
  rows,
  coachMap,
  compact = false,
}: {
  rows: StandingRow[];
  coachMap: Map<number, Coach>;
  compact?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">{fr.standings.title}</caption>
          <thead>
            <tr className="border-b border-outline-subtle bg-surface-muted/80 text-[11px] font-semibold uppercase tracking-wider text-on-surface-muted">
              <th scope="col" className="w-10 px-3 py-3 text-center">{fr.standings.columns.rank}</th>
              <th scope="col" className="px-3 py-3">{fr.standings.columns.team}</th>
              <th scope="col" className="px-3 py-3 text-center">Pts</th>
              <th scope="col" className="px-3 py-3 text-center">{fr.standings.columns.record}</th>
              {!compact && (
                <th scope="col" className="hidden px-3 py-3 text-center sm:table-cell">
                  G
                </th>
              )}
              <th scope="col" className="px-3 py-3 text-right">{fr.standings.columns.diff}</th>
              {!compact && (
                <th scope="col" className="hidden px-3 py-3 text-right sm:table-cell">
                  {fr.standings.columns.streak}
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-subtle/70">
            {rows.map((row) => {
              const coach = coachMap.get(row.coachId);
              if (!coach) return null;
              return (
                <tr
                  key={row.coachId}
                  className="transition-colors hover:bg-surface-elevated/45"
                >
                  <td className="px-3 py-3 text-center">
                    <RankBadge rank={row.rank} />
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/coachs/${coach.slug}`}
                      prefetch={false}
                      className="flex items-center gap-2.5 group"
                    >
                      <CoachAvatar
                        id={coach.id}
                        name={coach.name}
                        logoUrl={coach.logoUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-on-surface group-hover:text-primary">
                          {coach.teamName}
                        </p>
                        <p className="truncate text-xs text-on-surface-muted">{coach.name}</p>
                      </div>
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-center font-mono text-xs font-bold tabular-nums text-primary sm:text-sm">
                    {row.points}
                  </td>
                  <td className="px-3 py-3 text-center font-mono text-xs font-bold tabular-nums text-on-surface sm:text-sm">
                    {row.wins} - {row.losses}
                  </td>
                  {!compact && (
                    <td className="hidden px-3 py-3 text-center font-mono text-xs tabular-nums text-on-surface-muted sm:table-cell">
                      {row.gamesWon}-{row.gamesLost}
                    </td>
                  )}
                  <td
                    className={`px-3 py-3 text-right font-mono text-xs font-bold tabular-nums sm:text-sm ${
                      row.diff > 0
                        ? "text-success"
                        : row.diff < 0
                          ? "text-error"
                          : "text-on-surface-muted"
                    }`}
                  >
                    {formatDiff(row.diff)}
                  </td>
                  {!compact && (
                    <td className="hidden px-3 py-3 text-right sm:table-cell">
                      <StreakBadge streak={row.streak} />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
