import { revalidateTag, unstable_cache } from "next/cache";
import { getDb, isUndefinedTableError } from "@/lib/db/pool";

export type AnnouncementCategory = "info" | "urgent" | "draft" | "match";

export type LeagueAnnouncement = {
  id: number;
  title: string;
  body: string;
  category: AnnouncementCategory;
  createdBy: string;
  createdAt: Date;
};

type AnnouncementRow = Omit<LeagueAnnouncement, "id"> & {
  id: number | string;
};

const ANNOUNCEMENT_COLUMNS = `
  id,
  title,
  body,
  category,
  created_by as "createdBy",
  created_at as "createdAt"
`;

function mapAnnouncement(row: AnnouncementRow): LeagueAnnouncement {
  return {
    ...row,
    id: Number(row.id),
  };
}

const fetchAnnouncementsCached = unstable_cache(
  async (limit: number): Promise<LeagueAnnouncement[]> => {
    if (!process.env.DATABASE_URL) return [];

    const db = getDb();
    try {
      const result = await db.query<AnnouncementRow>(
        `SELECT ${ANNOUNCEMENT_COLUMNS}
         FROM league_announcements
         ORDER BY created_at DESC, id DESC
         LIMIT $1`,
        [limit]
      );
      return result.rows.map(mapAnnouncement);
    } catch (error) {
      if (!isUndefinedTableError(error)) throw error;
      console.warn(
        "[db] league_announcements is missing; returning no announcements."
      );
      return [];
    }
  },
  ["mdg-dl-announcements"],
  { revalidate: false, tags: ["announcements"] }
);

export async function listAnnouncements(
  limit = 5
): Promise<LeagueAnnouncement[]> {
  return fetchAnnouncementsCached(limit);
}

export async function createAnnouncement(input: {
  title: string;
  body: string;
  category?: AnnouncementCategory;
  createdBy: string;
}): Promise<LeagueAnnouncement> {
  const db = getDb();
  const result = await db.query<AnnouncementRow>(
    `INSERT INTO league_announcements (title, body, category, created_by)
     VALUES ($1, $2, $3, $4)
     RETURNING ${ANNOUNCEMENT_COLUMNS}`,
    [input.title, input.body, input.category ?? "info", input.createdBy]
  );
  const mapped = mapAnnouncement(result.rows[0]);
  try {
    revalidateTag("announcements", { expire: 0 });
  } catch {}
  return mapped;
}

export async function deleteAnnouncement(id: number): Promise<boolean> {
  const db = getDb();
  const result = await db.query(
    "DELETE FROM league_announcements WHERE id = $1",
    [id]
  );
  const deleted = (result.rowCount ?? 0) > 0;
  if (deleted) {
    try {
      revalidateTag("announcements", { expire: 0 });
    } catch {}
  }
  return deleted;
}
