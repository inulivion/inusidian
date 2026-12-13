import { and, asc, desc, eq, lte, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import {
  cardFields,
  cards,
  cardValues,
  type Card,
  type Deck,
} from "../db/schema";
import type { Database } from "../env";
import { nowDateTime, today } from "../lib/date";
import { newCardId } from "../lib/id";
import type { CardValuesInput } from "../schemas/card";
import { presentCard } from "./presenter";

const withValues = {
  cardValues: {
    columns: { content: true },
    with: { cardField: true },
    orderBy: asc(cardValues.cardFieldId),
  },
} as const;

/** デッキのカード一覧（新しい順）。dueOnly のときは今日が復習日のカードのみ（古い順） */
export async function listCards(
  db: Database,
  deckId: string,
  { dueOnly = false } = {},
) {
  const rows = await db.query.cards.findMany({
    where: dueOnly
      ? and(eq(cards.deckId, deckId), lte(cards.nextReviewDate, today()))
      : eq(cards.deckId, deckId),
    orderBy: dueOnly
      ? [asc(cards.createdAt), asc(cards.id)]
      : [desc(cards.createdAt), desc(cards.id)],
    with: withValues,
  });
  return rows.map(presentCard);
}

async function findCard(db: Database, cardId: string) {
  const row = await db.query.cards.findFirst({
    where: eq(cards.id, cardId),
    with: withValues,
  });
  if (!row) throw new HTTPException(404, { message: "Card not found" });
  return presentCard(row);
}

/**
 * カード詳細と、一覧（新しい順）での前後のカード ID。
 * nextId は一つ新しいカード、prevId は一つ古いカード（旧 API と同じ向き）。
 */
export async function getCardDetail(db: Database, card: Card) {
  const key = sql`(${cards.createdAt}, ${cards.id})`;
  const current = sql`(${card.createdAt}, ${card.id})`;
  const [detail, [next], [prev]] = await Promise.all([
    findCard(db, card.id),
    db
      .select({ id: cards.id })
      .from(cards)
      .where(and(eq(cards.deckId, card.deckId), sql`${key} > ${current}`))
      .orderBy(asc(cards.createdAt), asc(cards.id))
      .limit(1),
    db
      .select({ id: cards.id })
      .from(cards)
      .where(and(eq(cards.deckId, card.deckId), sql`${key} < ${current}`))
      .orderBy(desc(cards.createdAt), desc(cards.id))
      .limit(1),
  ]);
  return { ...detail, nextId: next?.id ?? null, prevId: prev?.id ?? null };
}

/** 指定フィールドがすべてデッキに属することを確認する */
async function assertFieldsBelongToDeck(
  db: Database,
  deckId: string,
  values: CardValuesInput,
) {
  const owned = await db
    .select({ id: cardFields.id })
    .from(cardFields)
    .where(eq(cardFields.deckId, deckId));
  const ids = new Set(owned.map((f) => f.id));
  if (values.some((v) => !ids.has(v.cardFieldId))) {
    throw new HTTPException(400, {
      message: "cardFieldId does not belong to the deck",
    });
  }
}

export async function createCard(
  db: Database,
  deck: Deck,
  values: CardValuesInput,
) {
  await assertFieldsBelongToDeck(db, deck.id, values);
  const id = newCardId();
  await db.batch([
    db.insert(cards).values({
      id,
      deckId: deck.id,
      successCount: 0,
      reviewInterval: 0,
      nextReviewDate: today(),
    }),
    db.insert(cardValues).values(
      values.map((v) => ({
        cardId: id,
        cardFieldId: v.cardFieldId,
        content: v.content,
      })),
    ),
  ]);
  return findCard(db, id);
}

/** カードの値を更新する。値が未登録のフィールドは追加する */
export async function updateCard(
  db: Database,
  card: Card,
  values: CardValuesInput,
) {
  await assertFieldsBelongToDeck(db, card.deckId, values);
  const now = nowDateTime();
  await db.batch([
    db
      .insert(cardValues)
      .values(
        values.map((v) => ({
          cardId: card.id,
          cardFieldId: v.cardFieldId,
          content: v.content,
        })),
      )
      .onConflictDoUpdate({
        target: [cardValues.cardId, cardValues.cardFieldId],
        set: { content: sql`excluded.content`, updatedAt: now },
      }),
    db.update(cards).set({ updatedAt: now }).where(eq(cards.id, card.id)),
  ]);
  return findCard(db, card.id);
}

export async function deleteCard(db: Database, card: Card) {
  await db.delete(cards).where(eq(cards.id, card.id));
}
