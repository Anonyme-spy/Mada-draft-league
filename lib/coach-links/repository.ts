import { getDb } from "@/lib/db/pool";
import { CoachLinkStatus } from "@/lib/league/coach-links";

export type CoachLink = {
  id: number;
  userId: string;
  coachId: number;
  discordAccountId: string | null;
  status: CoachLinkStatus;
  requestedAt: Date;
  reviewedBy: string | null;
  reviewedAt: Date | null;
};

export type AdminCoachLink = CoachLink & {
  userEmail: string | null;
  userName: string | null;
  profileDisplayName: string | null;
};

export type CoachLinkMutationResult =
  | { ok: true }
  | { ok: false; error: "not_found" | "invalid_state" | "conflict" };

function mapRowToCoachLink(row: any): CoachLink {
  return {
    id: Number(row.id),
    userId: row.user_id,
    coachId: Number(row.coach_id),
    discordAccountId: row.discord_account_id,
    status: row.status,
    requestedAt: row.requested_at,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
  };
}

export async function listCoachLinksForUser(userId: string): Promise<CoachLink[]> {
  if (!process.env.DATABASE_URL) return [];

  const db = getDb();
  const result = await db.query<any>(
    `SELECT id, user_id, coach_id, discord_account_id, status, requested_at, reviewed_by, reviewed_at
     FROM coach_links
     WHERE user_id = $1
     ORDER BY requested_at DESC`,
    [userId]
  );
  return result.rows.map(mapRowToCoachLink);
}

export async function listCoachLinksForAdmin(): Promise<AdminCoachLink[]> {
  const db = getDb();
  const result = await db.query<{
    id: number;
    user_id: string;
    coach_id: number;
    discord_account_id: string | null;
    status: CoachLinkStatus;
    requested_at: Date;
    reviewed_by: string | null;
    reviewed_at: Date | null;
    profile_display_name: string | null;
    user_email: string | null;
    user_name: string | null;
  }>(
    `SELECT
       cl.id, cl.user_id, cl.coach_id, cl.discord_account_id, cl.status,
       cl.requested_at, cl.reviewed_by, cl.reviewed_at,
       up.display_name as profile_display_name,
       u.email as user_email,
       u.name as user_name
     FROM coach_links cl
     LEFT JOIN user_profiles up ON up.user_id = cl.user_id
     LEFT JOIN neon_auth."user" u ON u.id::text = cl.user_id
     ORDER BY cl.requested_at DESC`
  );
  return result.rows.map((row) => ({
    ...mapRowToCoachLink({
      id: row.id,
      user_id: row.user_id,
      coach_id: row.coach_id,
      discord_account_id: row.discord_account_id,
      status: row.status,
      requested_at: row.requested_at,
      reviewed_by: row.reviewed_by,
      reviewed_at: row.reviewed_at,
    }),
    userEmail: row.user_email,
    userName: row.user_name,
    profileDisplayName: row.profile_display_name,
  }));
}

export async function createCoachLinkRequest(input: {
  userId: string;
  coachId: number;
  discordAccountId: string;
}): Promise<{ ok: true; link: CoachLink } | { ok: false; error: "already_requested" | "coach_already_linked" }> {
  const db = getDb();
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    // Check if user already has pending or approved link
    const userLinks = await client.query<any>(
      `SELECT id, status FROM coach_links WHERE user_id = $1 AND status IN ('pending', 'approved')`,
      [input.userId]
    );
    if (userLinks.rows.length > 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "already_requested" };
    }

    // Check if target coach already has an approved link
    const coachLinks = await client.query<any>(
      `SELECT id FROM coach_links WHERE coach_id = $1 AND status = 'approved'`,
      [input.coachId]
    );
    if (coachLinks.rows.length > 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "coach_already_linked" };
    }

    // Insert the new pending link
    const insertResult = await client.query<any>(
      `INSERT INTO coach_links (user_id, coach_id, discord_account_id, status, requested_at)
       VALUES ($1, $2, $3, 'pending', now())
       RETURNING id, user_id, coach_id, discord_account_id, status, requested_at, reviewed_by, reviewed_at`,
      [input.userId, input.coachId, input.discordAccountId]
    );

    await client.query("COMMIT");
    return { ok: true, link: mapRowToCoachLink(insertResult.rows[0]) };
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function approveCoachLink(
  linkId: number,
  adminEmail: string
): Promise<CoachLinkMutationResult> {
  const db = getDb();
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    // Lock the target row
    const targetResult = await client.query<any>(
      `SELECT id, user_id, coach_id, status FROM coach_links WHERE id = $1 FOR UPDATE`,
      [linkId]
    );

    if (targetResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "not_found" };
    }

    const target = targetResult.rows[0];
    if (target.status !== "pending") {
      await client.query("ROLLBACK");
      return { ok: false, error: "invalid_state" };
    }

    // Check for existing approved link for same user or coach
    const conflictResult = await client.query<any>(
      `SELECT 1 FROM coach_links
       WHERE status = 'approved'
       AND (user_id = $1 OR coach_id = $2)
       AND id != $3`,
      [target.user_id, target.coach_id, linkId]
    );

    if (conflictResult.rows.length > 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "conflict" };
    }

    // Mark other pending links for same user or coach as rejected
    await client.query(
      `UPDATE coach_links
       SET status = 'rejected', reviewed_by = $1, reviewed_at = now()
       WHERE status = 'pending'
       AND (user_id = $2 OR coach_id = $3)
       AND id != $4`,
      [adminEmail, target.user_id, target.coach_id, linkId]
    );

    // Approve the target link
    const updateResult = await client.query<any>(
      `UPDATE coach_links
       SET status = 'approved', reviewed_by = $1, reviewed_at = now()
       WHERE id = $2
       RETURNING id`,
      [adminEmail, linkId]
    );

    if (updateResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "not_found" };
    }

    await client.query("COMMIT");
    return { ok: true };
  } catch (e: any) {
    await client.query("ROLLBACK");
    // Handle unique constraint violation (23505)
    if (e.code === "23505") {
      return { ok: false, error: "conflict" };
    }
    throw e;
  } finally {
    client.release();
  }
}

export async function rejectCoachLink(
  linkId: number,
  adminEmail: string
): Promise<CoachLinkMutationResult> {
  const db = getDb();
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    const targetResult = await client.query<any>(
      `SELECT id, status FROM coach_links WHERE id = $1 FOR UPDATE`,
      [linkId]
    );

    if (targetResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "not_found" };
    }

    const target = targetResult.rows[0];
    if (target.status !== "pending") {
      await client.query("ROLLBACK");
      return { ok: false, error: "invalid_state" };
    }

    const updateResult = await client.query(
      `UPDATE coach_links
       SET status = 'rejected', reviewed_by = $1, reviewed_at = now()
       WHERE id = $2`,
      [adminEmail, linkId]
    );

    if (updateResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "not_found" };
    }

    await client.query("COMMIT");
    return { ok: true };
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function revokeCoachLink(
  linkId: number,
  adminEmail: string
): Promise<CoachLinkMutationResult> {
  const db = getDb();
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    const targetResult = await client.query<any>(
      `SELECT id, status FROM coach_links WHERE id = $1 FOR UPDATE`,
      [linkId]
    );

    if (targetResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "not_found" };
    }

    const target = targetResult.rows[0];
    if (target.status !== "approved") {
      await client.query("ROLLBACK");
      return { ok: false, error: "invalid_state" };
    }

    const updateResult = await client.query(
      `UPDATE coach_links
       SET status = 'rejected', reviewed_by = $1, reviewed_at = now()
       WHERE id = $2`,
      [adminEmail, linkId]
    );

    if (updateResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return { ok: false, error: "not_found" };
    }

    await client.query("COMMIT");
    return { ok: true };
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}