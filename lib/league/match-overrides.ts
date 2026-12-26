import { revalidateTag, unstable_cache } from "next/cache";
import { getDb, isUndefinedTableError } from "@/lib/db/pool";
import type { Match } from "@/lib/sheet/schemas";

export type MatchResultOverride = {
  matchKey: string;
  scoreA: number;
  scoreB: number;
  diffA: number;
  replayUrl: string | null;
  updatedBy: string;
  updatedAt: Date;
};

type MatchOverrideRow = Omit<
  MatchResultOverride,
  "scoreA" | "scoreB" | "diffA"
> & {
  scoreA: number | string;
  scoreB: number | string;
  diffA: number | string;
};

const OVERRIDE_COLUMNS = `
  match_key as "matchKey",
  score_a as "scoreA",
  score_b as "scoreB",
  diff_a as "diffA",
  replay_url as "replayUrl",
  updated_by as "updatedBy",
  updated_at as "updatedAt"
`;

function mapOverride(row: MatchOverrideRow): MatchResultOverride {
  return {
    ...row,
    scoreA: Number(row.scoreA),
    scoreB: Number(row.scoreB),
    diffA: Number(row.diffA),
  };
}

const fetchMatchResultOverridesCached = unstable_cache(
  async (): Promise<MatchResultOverride[]> => {
    if (!process.env.DATABASE_URL) return [];

    const db = getDb();
    try {
      const result = await db.query<MatchOverrideRow>(
        `SELECT ${OVERRIDE_COLUMNS} FROM match_result_overrides`
      );
      return result.rows.map(mapOverride);
    } catch (error) {
      if (!isUndefinedTableError(error)) throw error;
      console.warn(
        "[db] match_result_overrides is missing; using the unmodified match results."
      );
      return [];
    }
  },
  ["mdg-dl-match-overrides"],
  { revalidate: false, tags: ["overrides"] }
);

export async function listMatchResultOverrides(): Promise<
  Map<string, MatchResultOverride>
> {
  const rows = await fetchMatchResultOverridesCached();
  const map = new Map<string, MatchResultOverride>();
  for (const row of rows) {
    map.set(row.matchKey, row);
  }
  return map;
}

export async function upsertMatchResultOverride(input: {
  matchKey: string;
  scoreA: number;
  scoreB: number;
  diffA?: number;
  replayUrl?: string | null;
  updatedBy: string;
}): Promise<MatchResultOverride> {
  const db = getDb();
  const result = await db.query<MatchOverrideRow>(
    `INSERT INTO match_result_overrides (
       match_key, score_a, score_b, diff_a, replay_url, updated_by, updated_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, now())
     ON CONFLICT (match_key) DO UPDATE SET
       score_a = EXCLUDED.score_a,
       score_b = EXCLUDED.score_b,
       diff_a = EXCLUDED.diff_a,
       replay_url = EXCLUDED.replay_url,
       updated_by = EXCLUDED.updated_by,
       updated_at = now()
     RETURNING ${OVERRIDE_COLUMNS}`,
    [
      input.matchKey,
      input.scoreA,
      input.scoreB,
      input.diffA ?? 0,
      input.replayUrl ?? null,
      input.updatedBy,
    ]
  );
  const mapped = mapOverride(result.rows[0]);
  try {
    revalidateTag("overrides", { expire: 0 });
  } catch {
    // Ignore when called outside a Next.js request context (e.g., tests)
  }
  return mapped;
}

export function applyMatchOverrides(
  matches: Match[],
  overrides: Map<string, MatchResultOverride>
): Match[] {
  if (overrides.size === 0) return matches;

  return matches.map((match) => {
    const override = overrides.get(match.id);
    if (!override) return match;
    return {
      ...match,
      status: "played",
      scoreA: override.scoreA,
      scoreB: override.scoreB,
      diffA: override.diffA,
      diffB: override.diffA === 0 ? 0 : -override.diffA,
    };
  });
}
