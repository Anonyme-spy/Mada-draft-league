import type { Match } from "@/lib/sheet/schemas";

export function orientMatchForCoach(match: Match, coachId: number): Match {
  if (match.coachBId !== coachId) return match;
  // Keep id so the match detail route still resolves.
  return {
    ...match,
    coachAId: match.coachBId,
    coachBId: match.coachAId,
    scoreA: match.scoreB,
    scoreB: match.scoreA,
    diffA: match.diffB,
    diffB: match.diffA,
  };
}
