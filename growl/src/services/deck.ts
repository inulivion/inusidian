import { and, asc, desc, eq, sql } from "drizzle-orm";
import { cardFields, cards, decks, type Deck } from "../db/schema";
import type { Database } from "../env";
import { toApiDateTime, today } from "../lib/date";
import { newDeckId } from "../lib/id";
import type { CreateDeckInput, UpdateDeckInput } from "../schemas/deck";
import { listCards } from "./card";
import { presentCardField } from "./presenter";

/** デッキ一覧（新しい順）。カード数と今日の復習対象数を 1 クエリで集計する */
export async function listDecks(db: Database, userId: string) {
  const rows = await db
    .select({
      id: decks.id,
      deckName: decks.deckName,
      deckDescription: decks.deckDescription,
      createdAt: decks.createdAt,
      cardCount: sql<number>`count(${cards.id})`,
      dueCardCount: sql<number>`coalesce(sum(${cards.nextReviewDate} <= ${today()}), 0)`,
    })
    .from(decks)
    .leftJoin(cards, eq(cards.deckId, decks.id))
    .where(eq(decks.userId, userId))
    .groupBy(decks.id)
    .orderBy(desc(decks.createdAt), desc(decks.id));
  return rows.map((r) => ({ ...r, createdAt: toApiDateTime(r.createdAt) }));
}

async function getDeckWithFields(db: Database, deckId: string) {
  const deck = await db.query.decks.findFirst({
    where: eq(decks.id, deckId),
    with: { cardFields: { orderBy: asc(cardFields.id) } },
  });
  if (!deck) throw new Error(`Deck ${deckId} disappeared`);
  return {
    id: deck.id,
    deckName: deck.deckName,
    deckDescription: deck.deckDescription,
    createdAt: toApiDateTime(deck.createdAt),
    updatedAt: toApiDateTime(deck.updatedAt),
    cardFields: deck.cardFields.map(presentCardField),
  };
}

/** デッキ詳細（フィールドとカード一覧を含む） */
export async function getDeckDetail(db: Database, deck: Deck) {
  const [detail, cardList] = await Promise.all([
    getDeckWithFields(db, deck.id),
    listCards(db, deck.id),
  ]);
  return { ...detail, cards: cardList };
}

export async function createDeck(
  db: Database,
  userId: string,
  input: CreateDeckInput,
) {
  const id = newDeckId();
  await db.batch([
    db.insert(decks).values({
      id,
      userId,
      deckName: input.deckName,
      deckDescription: input.deckDescription,
    }),
    db.insert(cardFields).values(
      input.cardFields.map((f) => ({
        deckId: id,
        fieldName: f.fieldName,
        fieldType: f.fieldType,
      })),
    ),
  ]);
  return getDeckWithFields(db, id);
}

/** デッキ名・説明と既存フィールド名を更新する。デッキに属さない fieldId は無視する */
export async function updateDeck(
  db: Database,
  deck: Deck,
  input: UpdateDeckInput,
) {
  await db.batch([
    db
      .update(decks)
      .set({ deckName: input.deckName, deckDescription: input.deckDescription })
      .where(eq(decks.id, deck.id)),
    ...input.cardFields.map((f) =>
      db
        .update(cardFields)
        .set({ fieldName: f.fieldName })
        .where(
          and(eq(cardFields.id, f.fieldId), eq(cardFields.deckId, deck.id)),
        ),
    ),
  ]);
  return getDeckWithFields(db, deck.id);
}

/** デッキを削除する（フィールド・カード・値・ログは外部キーの ON DELETE CASCADE で削除） */
export async function deleteDeck(db: Database, deck: Deck) {
  await db.delete(decks).where(eq(decks.id, deck.id));
}
