import { revalidateTag, unstable_cache } from "next/cache";
import { getDb } from "@/lib/db/pool";

export type TransactionProposalType = "free_agency" | "trade";
export type TransactionProposalStatus = "pending" | "approved" | "rejected";

export type TransactionProposal = {
  id: number;
  userId: string;
  coachId: number;
  type: TransactionProposalType;
  pokemonOut: string;
  pokemonIn: string;
  otherCoachId: number | null;
  notes: string | null;
  status: TransactionProposalStatus;
  createdAt: Date;
  reviewedBy: string | null;
  reviewedAt: Date | null;
};

type TransactionProposalRow = Omit<
  TransactionProposal,
  "id" | "coachId" | "otherCoachId"
> & {
  id: number | string;
  coachId: number | string;
  otherCoachId: number | string | null;
};

const PROPOSAL_COLUMNS = `
  id,
  user_id as "userId",
  coach_id as "coachId",
  type,
  pokemon_out as "pokemonOut",
  pokemon_in as "pokemonIn",
  other_coach_id as "otherCoachId",
  notes,
  status,
  created_at as "createdAt",
  reviewed_by as "reviewedBy",
  reviewed_at as "reviewedAt"
`;

function mapProposal(row: TransactionProposalRow): TransactionProposal {
  return {
    ...row,
    id: Number(row.id),
    coachId: Number(row.coachId),
    otherCoachId: row.otherCoachId === null ? null : Number(row.otherCoachId),
  };
}

const fetchProposalsCached = unstable_cache(
  async (): Promise<TransactionProposal[]> => {
    if (!process.env.DATABASE_URL) return [];

    const db = getDb();
    const result = await db.query<TransactionProposalRow>(
      `SELECT ${PROPOSAL_COLUMNS}
       FROM transaction_proposals
       ORDER BY created_at DESC, id DESC`
    );
    return result.rows.map(mapProposal);
  },
  ["mdg-dl-transaction-proposals"],
  { revalidate: false, tags: ["proposals"] }
);

export async function listTransactionProposals(): Promise<
  TransactionProposal[]
> {
  return fetchProposalsCached();
}

export async function createTransactionProposal(input: {
  userId: string;
  coachId: number;
  type: TransactionProposalType;
  pokemonOut: string;
  pokemonIn: string;
  otherCoachId?: number | null;
  notes?: string | null;
}): Promise<TransactionProposal> {
  const db = getDb();
  const result = await db.query<TransactionProposalRow>(
    `INSERT INTO transaction_proposals (
       user_id, coach_id, type, pokemon_out, pokemon_in, other_coach_id, notes
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${PROPOSAL_COLUMNS}`,
    [
      input.userId,
      input.coachId,
      input.type,
      input.pokemonOut,
      input.pokemonIn,
      input.otherCoachId ?? null,
      input.notes ?? null,
    ]
  );
  const mapped = mapProposal(result.rows[0]);
  try {
    revalidateTag("proposals", { expire: 0 });
  } catch {}
  return mapped;
}

export async function reviewTransactionProposal(input: {
  id: number;
  status: Exclude<TransactionProposalStatus, "pending">;
  reviewedBy: string;
}): Promise<TransactionProposal | null> {
  const db = getDb();
  const result = await db.query<TransactionProposalRow>(
    `UPDATE transaction_proposals
     SET status = $2, reviewed_by = $3, reviewed_at = now()
     WHERE id = $1 AND status = 'pending'
     RETURNING ${PROPOSAL_COLUMNS}`,
    [input.id, input.status, input.reviewedBy]
  );
  if (!result.rows[0]) return null;
  const mapped = mapProposal(result.rows[0]);
  try {
    revalidateTag("proposals", { expire: 0 });
  } catch {}
  return mapped;
}
