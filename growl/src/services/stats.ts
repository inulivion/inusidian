import { and, eq, gte, lt, sql } from "drizzle-orm";
import { cardLogs, cards, decks } from "../db/schema";
import type { Database } from "../env";
import { addDays, monthRange, today } from "../lib/date";

const HISTORY_DAYS = 7;
const MAX_SUCCESS_BUCKET = 5;

/** 直近 7 日間（今日を含む）の日別 新規カード数・復習数 */
export async function getLearningHistory(db: Database, userId: string) {
  const end = today();
  const start = addDays(end, -(HISTORY_DAYS - 1));
  const since = `${start} 00:00:00`;

  const cardDay = sql<string>`substr(${cards.createdAt}, 1, 10)`;
  const logDay = sql<string>`substr(${cardLogs.createdAt}, 1, 10)`;

  const [newCards, reviews] = await Promise.all([
    db
      .select({ date: cardDay, count: sql<number>`count(*)` })
      .from(cards)
      .innerJoin(decks, eq(decks.id, cards.deckId))
      .where(and(eq(decks.userId, userId), gte(cards.createdAt, since)))
      .groupBy(cardDay),
    db
      .select({ date: logDay, count: sql<number>`count(*)` })
      .from(cardLogs)
      .innerJoin(cards, eq(cards.id, cardLogs.cardId))
      .innerJoin(decks, eq(decks.id, cards.deckId))
      .where(and(eq(decks.userId, userId), gte(cardLogs.createdAt, since)))
      .groupBy(logDay),
  ]);

  const newMap = new Map(newCards.map((r) => [r.date, r.count]));
  const reviewMap = new Map(reviews.map((r) => [r.date, r.count]));
  return Array.from({ length: HISTORY_DAYS }, (_, i) => {
    const date = addDays(start, i);
    return {
      date,
      newCards: newMap.get(date) ?? 0,
      reviewedCards: reviewMap.get(date) ?? 0,
    };
  });
}

/** 成功回数ごとのカード数（1〜5、5 は 5 回以上。0 回は含めない） */
export async function getCardSuccessDistribution(db: Database, userId: string) {
  const bucket = sql<number>`min(${cards.successCount}, ${MAX_SUCCESS_BUCKET})`;
  const rows = await db
    .select({ bucket, count: sql<number>`count(*)` })
    .from(cards)
    .innerJoin(decks, eq(decks.id, cards.deckId))
    .where(and(eq(decks.userId, userId), gte(cards.successCount, 1)))
    .groupBy(bucket);

  const map = new Map(rows.map((r) => [r.bucket, r.count]));
  return Array.from({ length: MAX_SUCCESS_BUCKET }, (_, i) => ({
    successCount: i + 1,
    cardsCount: map.get(i + 1) ?? 0,
  }));
}

/** 指定月で学習（復習 or カード作成）した日の一覧 */
export async function getStudiedDays(
  db: Database,
  userId: string,
  year: number,
  month: number,
) {
  const { start, end } = monthRange(year, month);
  const from = `${start} 00:00:00`;
  const to = `${end} 00:00:00`;

  const cardDay = sql<number>`cast(substr(${cards.createdAt}, 9, 2) as integer)`;
  const logDay = sql<number>`cast(substr(${cardLogs.createdAt}, 9, 2) as integer)`;

  const [fromCards, fromLogs] = await Promise.all([
    db
      .selectDistinct({ day: cardDay })
      .from(cards)
      .innerJoin(decks, eq(decks.id, cards.deckId))
      .where(
        and(
          eq(decks.userId, userId),
          gte(cards.createdAt, from),
          lt(cards.createdAt, to),
        ),
      ),
    db
      .selectDistinct({ day: logDay })
      .from(cardLogs)
      .innerJoin(cards, eq(cards.id, cardLogs.cardId))
      .innerJoin(decks, eq(decks.id, cards.deckId))
      .where(
        and(
          eq(decks.userId, userId),
          gte(cardLogs.createdAt, from),
          lt(cardLogs.createdAt, to),
        ),
      ),
  ]);

  const days = new Set([...fromCards, ...fromLogs].map((r) => r.day));
  return { studiedDays: [...days].sort((a, b) => a - b) };
}
