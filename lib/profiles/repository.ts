import { getDb } from "@/lib/db/pool";

export type UserProfile = {
  userId: string;
  displayName: string;
  bio: string | null;
  updatedAt: Date;
};

export async function getOrCreateProfile(
  userId: string,
  defaultDisplayName: string
): Promise<UserProfile> {
  const db = getDb();
  await db.query(
    `INSERT INTO user_profiles (user_id, display_name, bio)
     VALUES ($1, $2, NULL)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId, defaultDisplayName]
  );
  const result = await db.query<UserProfile>(
    `SELECT user_id as "userId", display_name as "displayName", bio, updated_at as "updatedAt"
     FROM user_profiles
     WHERE user_id = $1`,
    [userId]
  );
  return result.rows[0];
}

export async function updateProfile(
  userId: string,
  displayName: string,
  bio: string | null
): Promise<UserProfile> {
  const db = getDb();
  await db.query(
    `INSERT INTO user_profiles (user_id, display_name, bio, updated_at)
     VALUES ($1, $2, $3, now())
     ON CONFLICT (user_id) DO UPDATE SET
       display_name = EXCLUDED.display_name,
       bio = EXCLUDED.bio,
       updated_at = now()`,
    [userId, displayName, bio]
  );
  const result = await db.query<UserProfile>(
    `SELECT user_id as "userId", display_name as "displayName", bio, updated_at as "updatedAt"
     FROM user_profiles
     WHERE user_id = $1`,
    [userId]
  );
  return result.rows[0];
}