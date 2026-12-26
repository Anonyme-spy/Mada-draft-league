import { revalidateTag, unstable_cache } from "next/cache";
import { getDb } from "@/lib/db/pool";

export type PredictionRow = {
  id: number;
  userId: string;
  matchKey: string;
  pickCoachId: number;
};

const fetchKickoffsCached = unstable_cache(
  async (): Promise<Array<[string, string]>> => {
    if (!process.env.DATABASE_URL) return [];

    const db = getDb();
    const result = await db.query<{ match_key: string; kickoff_at: Date }>(
      "SELECT match_key, kickoff_at FROM match_kickoffs"
    );
    return result.rows.map((row) => [
      row.match_key,
      new Date(row.kickoff_at).toISOString(),
    ]);
  },
  ["mdg-dl-kickoffs"],
  { revalidate: false, tags: ["kickoffs"] }
);

export async function listKickoffs(): Promise<Map<string, Date>> {
  const entries = await fetchKickoffsCached();
  return new Map(entries.map(([k, v]) => [k, new Date(v)]));
}

export async function getKickoff(matchKey: string): Promise<Date | null> {
  const db = getDb();
  const result = await db.query<{ kickoff_at: Date }>(
    "SELECT kickoff_at FROM match_kickoffs WHERE match_key = $1",
    [matchKey]
  );
  return result.rows[0]?.kickoff_at ?? null;
}

export async function upsertKickoff(
  matchKey: string,
  kickoffAt: Date,
  updatedBy: string
): Promise<void> {
  const db = getDb();
  await db.query(
    `INSERT INTO match_kickoffs (match_key, kickoff_at, updated_by, updated_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (match_key) DO UPDATE SET
       kickoff_at = EXCLUDED.kickoff_at,
       updated_by = EXCLUDED.updated_by,
       updated_at = now()`,
    [matchKey, kickoffAt, updatedBy]
  );
  try {
    revalidateTag("kickoffs", { expire: 0 });
  } catch {}
}

export async function deleteKickoff(matchKey: string): Promise<void> {
  const db = getDb();
  await db.query("DELETE FROM match_kickoffs WHERE match_key = $1", [matchKey]);
  try {
    revalidateTag("kickoffs", { expire: 0 });
  } catch {}
}

export async function listPredictionsForMatches(
  matchKeys: string[]
): Promise<PredictionRow[]> {
  if (matchKeys.length === 0 || !process.env.DATABASE_URL) return [];

  const db = getDb();
  const placeholders = matchKeys.map((_, i) => `$${i + 1}`).join(", ");
  const result = await db.query<PredictionRow>(
    `SELECT id, user_id as "userId", match_key as "matchKey", pick_coach_id as "pickCoachId"
     FROM predictions
     WHERE match_key IN (${placeholders})`,
    matchKeys
  );
  return result.rows;
}

export async function savePrediction(
  userId: string,
  matchKey: string,
  pickCoachId: number
): Promise<void> {
  const db = getDb();
  await db.query(
    `INSERT INTO predictions (user_id, match_key, pick_coach_id, updated_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (user_id, match_key) DO UPDATE SET
       pick_coach_id = EXCLUDED.pick_coach_id,
       updated_at = now()`,
    [userId, matchKey, pickCoachId]
  );
}