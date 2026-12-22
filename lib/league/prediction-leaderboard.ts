import { getMatchWinner } from "@/lib/league/predictions";
import type { Match } from "@/lib/sheet/schemas";

export type PredictionLeaderboardEntry = {
  userId: string;
  displayName: string;
  points: number;
  total: number;
};

export function computePredictionLeaderboard(
  predictions: readonly {
    userId: string;
    matchKey: string;
    pickCoachId: number;
  }[],
  matches: readonly Pick<
    Match,
    "id" | "status" | "scoreA" | "scoreB" | "coachAId" | "coachBId"
  >[],
  profiles:
    | readonly { userId: string; displayName: string }[]
    | ReadonlyMap<string, string>
): PredictionLeaderboardEntry[] {
  const winnerByMatch = new Map<string, number>();
  for (const match of matches) {
    const winner = getMatchWinner(match);
    if (winner !== null) {
      winnerByMatch.set(match.id, winner);
    }
  }

  const nameByUserId: ReadonlyMap<string, string> =
    "get" in profiles
      ? profiles
      : new Map(profiles.map((p) => [p.userId, p.displayName]));

  const counts = new Map<string, { points: number; total: number }>();
  for (const prediction of predictions) {
    const winner = winnerByMatch.get(prediction.matchKey);
    if (winner === undefined) continue;

    const entry = counts.get(prediction.userId) ?? { points: 0, total: 0 };
    entry.total += 1;
    if (prediction.pickCoachId === winner) {
      entry.points += 1;
    }
    counts.set(prediction.userId, entry);
  }

  const entries: PredictionLeaderboardEntry[] = [];
  for (const [userId, { points, total }] of counts) {
    entries.push({
      userId,
      displayName: nameByUserId.get(userId) || userId,
      points,
      total,
    });
  }

  entries.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (a.total !== b.total) return a.total - b.total;
    return (
      a.displayName.localeCompare(b.displayName) ||
      a.userId.localeCompare(b.userId)
    );
  });

  return entries;
}
