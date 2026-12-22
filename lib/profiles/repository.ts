import { getDb } from "@/lib/db/pool";

export type UserProfile = {
  userId: string;
  displayName: string;
  bio: string | null;
  favoritePokemon: string | null;
  favoriteCoachId: number | null;
  showdownUsername: string | null;
  notifyPredictions: boolean;
  notifyTransactions: boolean;
  updatedAt: Date;
};

const PROFILE_COLUMNS = `
  user_id as "userId",
  display_name as "displayName",
  bio,
  favorite_pokemon as "favoritePokemon",
  favorite_coach_id as "favoriteCoachId",
  showdown_username as "showdownUsername",
  notify_predictions as "notifyPredictions",
  notify_transactions as "notifyTransactions",
  updated_at as "updatedAt"
`;

type ProfileRow = Omit<
  UserProfile,
  "favoriteCoachId" | "notifyPredictions" | "notifyTransactions"
> & {
  favoriteCoachId: number | string | null;
  notifyPredictions: boolean;
  notifyTransactions: boolean;
};

function mapProfile(row: ProfileRow | undefined): UserProfile {
  if (!row) {
    throw new Error("Profile row was not returned.");
  }
  return {
    ...row,
    favoriteCoachId:
      row.favoriteCoachId === null ? null : Number(row.favoriteCoachId),
    notifyPredictions: Boolean(row.notifyPredictions),
    notifyTransactions: Boolean(row.notifyTransactions),
  };
}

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
  const result = await db.query<ProfileRow>(
    `SELECT ${PROFILE_COLUMNS}
     FROM user_profiles
     WHERE user_id = $1`,
    [userId]
  );
  return mapProfile(result.rows[0]);
}

export async function updateProfile(
  userId: string,
  displayName: string,
  bio: string | null,
  favoritePokemon: string | null,
  favoriteCoachId: number | null,
  showdownUsername: string | null = null,
  notifyPredictions = true,
  notifyTransactions = true
): Promise<UserProfile> {
  const db = getDb();
  const result = await db.query<ProfileRow>(
    `INSERT INTO user_profiles (
       user_id, display_name, bio, favorite_pokemon, favorite_coach_id,
       showdown_username, notify_predictions, notify_transactions, updated_at
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
     ON CONFLICT (user_id) DO UPDATE SET
       display_name = EXCLUDED.display_name,
       bio = EXCLUDED.bio,
       favorite_pokemon = EXCLUDED.favorite_pokemon,
       favorite_coach_id = EXCLUDED.favorite_coach_id,
       showdown_username = EXCLUDED.showdown_username,
       notify_predictions = EXCLUDED.notify_predictions,
       notify_transactions = EXCLUDED.notify_transactions,
       updated_at = now()
     RETURNING ${PROFILE_COLUMNS}`,
    [
      userId,
      displayName,
      bio,
      favoritePokemon,
      favoriteCoachId,
      showdownUsername,
      notifyPredictions,
      notifyTransactions,
    ]
  );
  return mapProfile(result.rows[0]);
}

export async function listAllProfileNames(): Promise<
  Array<{ userId: string; displayName: string }>
> {
  if (!process.env.DATABASE_URL) return [];

  const db = getDb();
  const result = await db.query<{ userId: string; displayName: string }>(
    `SELECT user_id as "userId", display_name as "displayName"
     FROM user_profiles`
  );
  return result.rows;
}
