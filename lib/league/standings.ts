import type { Coach, Match, StandingRow } from "@/lib/sheet/schemas";

interface CoachAcc {
  coachId: number;
  points: number;
  wins: number;
  losses: number;
  gamesWon: number;
  gamesLost: number;
  diff: number;
  opponents: number[];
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
 * Pure tie-breaker & ranking function matching the official Google Sheet.
 * Order: Points (desc) -> Wins (desc) -> Point Diff (desc) -> Head-to-Head -> SoS (desc) -> Coach ID (asc).
 */
export function compareStandingRows(
  a: StandingRow,
  b: StandingRow,
  playedMatches: Match[]
): number {
  if (b.points !== a.points) return b.points - a.points;
  if (b.wins !== a.wins) return b.wins - a.wins;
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

  if (b.sos !== a.sos) return b.sos - a.sos;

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
        points: 0,
        wins: 0,
        losses: 0,
        gamesWon: 0,
        gamesLost: 0,
        diff: 0,
        opponents: [],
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
      accA.gamesWon += m.scoreA;
      accA.gamesLost += m.scoreB;
      accB.gamesWon += m.scoreB;
      accB.gamesLost += m.scoreA;
      accA.opponents.push(m.coachBId);
      accB.opponents.push(m.coachAId);

      // BO3 Series Points: 2-0 = 3/0, 2-1 = 2/1
      if (m.scoreA > m.scoreB) {
        accA.wins += 1;
        accA.points += m.scoreB === 0 ? 3 : 2;
        accA.results.push("W");
        accB.losses += 1;
        accB.points += m.scoreB > 0 ? 1 : 0;
        accB.results.push("L");
      } else if (m.scoreB > m.scoreA) {
        accB.wins += 1;
        accB.points += m.scoreA === 0 ? 3 : 2;
        accB.results.push("W");
        accA.losses += 1;
        accA.points += m.scoreA > 0 ? 1 : 0;
        accA.results.push("L");
      }
    }

    const unsorted: StandingRow[] = Array.from(accMap.values()).map((acc) => {
      const oppPointsSum = acc.opponents.reduce(
        (sum, oppId) => sum + (accMap.get(oppId)?.points ?? 0),
        0
      );
      const sos =
        acc.opponents.length > 0
          ? Math.round((oppPointsSum / acc.opponents.length) * 100) / 100
          : 0;

      return {
        rank: 1,
        coachId: acc.coachId,
        points: acc.points,
        wins: acc.wins,
        losses: acc.losses,
        gamesWon: acc.gamesWon,
        gamesLost: acc.gamesLost,
        diff: acc.diff,
        sos,
        streak: computeStreak(acc.results),
      };
    });

    unsorted.sort((a, b) => compareStandingRows(a, b, matchesUpToWeek));
    result[String(week)] = unsorted.map((row, idx) => ({
      ...row,
      rank: idx + 1,
    }));
  }

  return result;
}
