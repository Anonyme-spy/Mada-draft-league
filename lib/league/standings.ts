import type { Coach, Match, StandingRow } from "@/lib/sheet/schemas";

interface CoachAcc {
  coachId: number;
  wins: number;
  losses: number;
  diff: number;
  results: Array<"W" | "L">;
}

function computeStreak(results: Array<"W" | "L">): string {
  if (results.length === 0) return "W0";
  const last = results[results.length - 1];
  let count = 0;
  for (let i = results.length - 1; i >= 0; i -= 1) {
    if (results[i] === last) count += 1;
    else break;
  }
  return `${last}${count}`;
}

/**
 * Pure tie-breaker & ranking function.
 * Order: Wins (desc) -> Losses (asc) -> Point Diff (desc) -> Head-to-Head -> Coach ID (asc).
 */
export function compareStandingRows(
  a: StandingRow,
  b: StandingRow,
  playedMatches: Match[]
): number {
  if (b.wins !== a.wins) return b.wins - a.wins;
  if (a.losses !== b.losses) return a.losses - b.losses;
  if (b.diff !== a.diff) return b.diff - a.diff;

  // Head-to-head check among played matches
  let h2hBalance = 0;
  for (const m of playedMatches) {
    if (m.status !== "played" || m.scoreA === undefined || m.scoreB === undefined) {
      continue;
    }
    if (m.coachAId === a.coachId && m.coachBId === b.coachId) {
      if (m.scoreA > m.scoreB) h2hBalance -= 1;
      else if (m.scoreB > m.scoreA) h2hBalance += 1;
    } else if (m.coachAId === b.coachId && m.coachBId === a.coachId) {
      if (m.scoreA > m.scoreB) h2hBalance += 1;
      else if (m.scoreB > m.scoreA) h2hBalance -= 1;
    }
  }
  if (h2hBalance !== 0) return h2hBalance;

  return a.coachId - b.coachId;
}

export function computeWeeklyStandings(
  coaches: Coach[],
  matches: Match[],
  totalWeeks: number
): Record<string, StandingRow[]> {
  const result: Record<string, StandingRow[]> = {};

  for (let week = 1; week <= totalWeeks; week += 1) {
    const accMap = new Map<number, CoachAcc>();
    for (const c of coaches) {
      accMap.set(c.id, {
        coachId: c.id,
        wins: 0,
        losses: 0,
        diff: 0,
        results: [],
      });
    }

    const matchesUpToWeek = matches
      .filter((m) => m.week <= week && m.status === "played")
      .sort((a, b) => a.week - b.week);

    for (const m of matchesUpToWeek) {
      if (m.scoreA === undefined || m.scoreB === undefined) continue;
      const accA = accMap.get(m.coachAId);
      const accB = accMap.get(m.coachBId);
      if (!accA || !accB) continue;

      const diffA = m.diffA ?? m.scoreA - m.scoreB;
      const diffB = m.diffB ?? m.scoreB - m.scoreA;

      accA.diff += diffA;
      accB.diff += diffB;

      if (m.scoreA > m.scoreB) {
        accA.wins += 1;
        accA.results.push("W");
        accB.losses += 1;
        accB.results.push("L");
      } else if (m.scoreB > m.scoreA) {
        accB.wins += 1;
        accB.results.push("W");
        accA.losses += 1;
        accA.results.push("L");
      }
    }

    const unsorted: StandingRow[] = Array.from(accMap.values()).map((acc) => ({
      rank: 1,
      coachId: acc.coachId,
      wins: acc.wins,
      losses: acc.losses,
      diff: acc.diff,
      streak: computeStreak(acc.results),
    }));

    unsorted.sort((a, b) => compareStandingRows(a, b, matchesUpToWeek));
    result[String(week)] = unsorted.map((row, idx) => ({
      ...row,
      rank: idx + 1,
    }));
  }

  return result;
}
