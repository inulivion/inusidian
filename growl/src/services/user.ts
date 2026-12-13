import { eq } from "drizzle-orm";
import { users } from "../db/schema";
import type { CurrentUser, Database } from "../env";
import { toApiDateTime } from "../lib/date";
import { newUserId } from "../lib/id";

const currentUserColumns = { id: users.id, email: users.email };

/** メールアドレスでユーザーを取得し、存在しなければ作成する（同時初回アクセスでも重複しない） */
export async function findOrCreateUserByEmail(
  db: Database,
  email: string,
): Promise<CurrentUser> {
  const existing = await db
    .select(currentUserColumns)
    .from(users)
    .where(eq(users.email, email))
    .get();
  if (existing) return existing;

  const id = newUserId();
  const [created] = await db
    .insert(users)
    .values({ id, userName: id, email })
    .onConflictDoNothing({ target: users.email })
    .returning(currentUserColumns);
  if (created) return created;

  // 並行リクエストが先に作成した場合
  const raced = await db
    .select(currentUserColumns)
    .from(users)
    .where(eq(users.email, email))
    .get();
  if (!raced) throw new Error("Failed to provision user");
  return raced;
}

export async function getProfile(db: Database, userId: string) {
  const user = await db.select().from(users).where(eq(users.id, userId)).get();
  if (!user) return undefined;
  return {
    id: user.id,
    userName: user.userName,
    email: user.email,
    avatarUrl: user.avatarUrl,
    createdAt: toApiDateTime(user.createdAt),
  };
}
