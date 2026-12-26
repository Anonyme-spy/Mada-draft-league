import type { Match } from "@/lib/sheet/schemas";

export type PredictionState = "open" | "locked" | "played";

export function getPredictionState(
  match: Pick<Match, "status">,
  kickoffAt: Date | null | undefined,
  now: Date = new Date()
): PredictionState {
  if (match.status === "played") return "played";
  if (kickoffAt && now.getTime() >= kickoffAt.getTime()) return "locked";
  return "open";
}

export function isValidPick(
  match: Pick<Match, "coachAId" | "coachBId">,
  coachId: number
): boolean {
  return coachId === match.coachAId || coachId === match.coachBId;
}

export function getMatchWinner(
  match: Pick<Match, "status" | "scoreA" | "scoreB" | "coachAId" | "coachBId">
): number | null {
  if (match.status !== "played") return null;
  if (match.scoreA === undefined || match.scoreB === undefined) return null;
  if (match.scoreA === match.scoreB) return null;
  return match.scoreA > match.scoreB ? match.coachAId : match.coachBId;
}

export function summarizePredictions(
  match: Pick<Match, "status" | "scoreA" | "scoreB" | "coachAId" | "coachBId">,
  pickedCoachIds: number[]
): {
  winnerCoachId: number | null;
  total: number;
  correct: number;
  winnerPercent: number | null;
} {
  const winnerCoachId = getMatchWinner(match);
  const total = pickedCoachIds.length;
  const correct =
    winnerCoachId === null
      ? 0
      : pickedCoachIds.filter((id) => id === winnerCoachId).length;
  const winnerPercent =
    total === 0 || winnerCoachId === null
      ? null
      : Math.round((correct / total) * 100);

  return { winnerCoachId, total, correct, winnerPercent };
}

export function sortPredictionMatches(
  matches: Match[],
  currentWeek: number
): Match[] {
  return [...matches].sort((a, b) => {
    const aCurrent = a.week === currentWeek ? 0 : 1;
    const bCurrent = b.week === currentWeek ? 0 : 1;
    if (aCurrent !== bCurrent) return aCurrent - bCurrent;
    if (a.week !== b.week) return a.week - b.week;
    const aScheduled = a.status === "scheduled" ? 0 : 1;
    const bScheduled = b.status === "scheduled" ? 0 : 1;
    return aScheduled - bScheduled;
  });
}
