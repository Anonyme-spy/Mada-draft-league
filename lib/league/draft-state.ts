import { revalidateTag, unstable_cache } from "next/cache";
import { getDb, isUndefinedTableError } from "@/lib/db/pool";

export type DraftStatus = "upcoming" | "live" | "paused" | "completed";

export type DraftState = {
  status: DraftStatus;
  currentRound: number;
  currentPick: number;
  currentCoachId: number | null;
  pickDeadlineAt: Date | null;
  updatedBy: string | null;
  updatedAt: Date | null;
};

type DraftStateRow = Omit<
  DraftState,
  "currentRound" | "currentPick" | "currentCoachId"
> & {
  currentRound: number | string;
  currentPick: number | string;
  currentCoachId: number | string | null;
};

const DRAFT_STATE_COLUMNS = `
  status,
  current_round as "currentRound",
  current_pick as "currentPick",
  current_coach_id as "currentCoachId",
  pick_deadline_at as "pickDeadlineAt",
  updated_by as "updatedBy",
  updated_at as "updatedAt"
`;

function defaultDraftState(): DraftState {
  return {
    status: "completed",
    currentRound: 1,
    currentPick: 1,
    currentCoachId: null,
    pickDeadlineAt: null,
    updatedBy: null,
    updatedAt: null,
  };
}

function mapDraftState(row: DraftStateRow): DraftState {
  return {
    ...row,
    currentRound: Number(row.currentRound),
    currentPick: Number(row.currentPick),
    currentCoachId:
      row.currentCoachId === null ? null : Number(row.currentCoachId),
  };
}

export const getDraftState = unstable_cache(
  async (): Promise<DraftState> => {
    if (!process.env.DATABASE_URL) return defaultDraftState();

    const db = getDb();
    try {
      const result = await db.query<DraftStateRow>(
        `SELECT ${DRAFT_STATE_COLUMNS}
         FROM draft_state
         WHERE id = 1`
      );
      return result.rows[0] ? mapDraftState(result.rows[0]) : defaultDraftState();
    } catch (error) {
      if (!isUndefinedTableError(error)) throw error;
      console.warn("[db] draft_state is missing; using the default draft state.");
      return defaultDraftState();
    }
  },
  ["mdg-dl-draft-state"],
  { revalidate: false, tags: ["draft-state"] }
);

export async function upsertDraftState(input: {
  status: DraftStatus;
  currentRound: number;
  currentPick: number;
  currentCoachId?: number | null;
  pickDeadlineAt?: Date | null;
  updatedBy: string;
}): Promise<DraftState> {
  const db = getDb();
  const result = await db.query<DraftStateRow>(
    `INSERT INTO draft_state (
       id, status, current_round, current_pick, current_coach_id,
       pick_deadline_at, updated_by, updated_at
     )
     VALUES (1, $1, $2, $3, $4, $5, $6, now())
     ON CONFLICT (id) DO UPDATE SET
       status = EXCLUDED.status,
       current_round = EXCLUDED.current_round,
       current_pick = EXCLUDED.current_pick,
       current_coach_id = EXCLUDED.current_coach_id,
       pick_deadline_at = EXCLUDED.pick_deadline_at,
       updated_by = EXCLUDED.updated_by,
       updated_at = now()
     RETURNING ${DRAFT_STATE_COLUMNS}`,
    [
      input.status,
      input.currentRound,
      input.currentPick,
      input.currentCoachId ?? null,
      input.pickDeadlineAt ?? null,
      input.updatedBy,
    ]
  );
  const mapped = mapDraftState(result.rows[0]);
  try {
    revalidateTag("draft-state", { expire: 0 });
  } catch {}
  return mapped;
}
