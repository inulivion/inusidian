import { asc, desc, eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import {
  cardFields,
  cardLogs,
  cards,
  cardValues,
  decks,
  type Deck,
} from "../db/schema";
import type { Database } from "../env";
import { nowDateTime, toApiDateTime, toDbDateTime, today } from "../lib/date";
import { newCardId, newDeckId } from "../lib/id";
import type { DeckIo } from "../schemas/deck-io";

/** デッキをカード・学習ログごとエクスポートする（旧 Spring 版と同じ JSON 形式） */
export async function exportDeck(db: Database, deck: Deck) {
  const [fields, cardRows] = await Promise.all([
    db
      .select()
      .from(cardFields)
      .where(eq(cardFields.deckId, deck.id))
      .orderBy(asc(cardFields.id)),
    db.query.cards.findMany({
      where: eq(cards.deckId, deck.id),
      orderBy: [desc(cards.createdAt), desc(cards.id)],
      with: {
        cardValues: {
          with: { cardField: true },
          orderBy: asc(cardValues.cardFieldId),
        },
        cardLogs: { orderBy: [asc(cardLogs.createdAt), asc(cardLogs.id)] },
      },
    }),
  ]);

  return {
    deckInfo: {
      deckName: deck.deckName,
      deckDescription: deck.deckDescription,
      createdAt: toApiDateTime(deck.createdAt),
      updatedAt: toApiDateTime(deck.updatedAt),
      cardFields: fields.map((f) => ({
        fieldName: f.fieldName,
        fieldType: f.fieldType,
      })),
    },
    cards: cardRows.map((card) => ({
      successCount: card.successCount,
      reviewInterval: card.reviewInterval,
      nextReviewDate: card.nextReviewDate,
      cardCreatedAt: toApiDateTime(card.createdAt),
      cardUpdatedAt: toApiDateTime(card.updatedAt),
      fieldValues: card.cardValues.map((v) => ({
        fieldName: v.cardField.fieldName,
        content: v.content,
      })),
      cardLogs: card.cardLogs.map((log) => ({
        answerTime: log.answerTime,
        nextReviewInterval: log.nextReviewInterval,
        createdAt: toApiDateTime(log.createdAt),
      })),
    })),
  };
}

/** 1 つのバインド変数に載せる JSON の上限（D1 の行・文字列サイズ上限 2MB に余裕を持たせる） */
const MAX_JSON_PARAM_BYTES = 512 * 1024;

/** JSON 化したサイズで配列を分割する */
function chunkByJsonSize<T>(items: T[]): string[] {
  const chunks: string[] = [];
  let current: string[] = [];
  let size = 2;
  for (const item of items) {
    const json = JSON.stringify(item);
    if (current.length > 0 && size + json.length + 1 > MAX_JSON_PARAM_BYTES) {
      chunks.push(`[${current.join(",")}]`);
      current = [];
      size = 2;
    }
    current.push(json);
    size += json.length + 1;
  }
  if (current.length > 0) chunks.push(`[${current.join(",")}]`);
  return chunks;
}

/**
 * デッキをインポートする。
 * 行データは JSON 配列として 1 つのバインド変数で渡し json_each で展開するため、
 * カード数に関わらず数個の SQL 文を 1 つの batch（=トランザクション）で実行できる。
 */
export async function importDeck(db: Database, userId: string, input: DeckIo) {
  const fieldNames = new Set(input.deckInfo.cardFields.map((f) => f.fieldName));
  for (const card of input.cards) {
    for (const v of card.fieldValues) {
      if (!fieldNames.has(v.fieldName)) {
        throw new HTTPException(400, {
          message: `Unknown fieldName: ${v.fieldName}`,
        });
      }
    }
  }

  const now = nowDateTime();
  const dt = (s: string | null | undefined, fallback = now) =>
    s ? toDbDateTime(s) : fallback;
  const deckId = newDeckId();

  const cardRows: unknown[] = [];
  const valueRows: unknown[] = [];
  const logRows: unknown[] = [];
  for (const card of input.cards) {
    const id = newCardId();
    const createdAt = dt(card.cardCreatedAt);
    const updatedAt = dt(card.cardUpdatedAt, createdAt);
    cardRows.push({
      id,
      successCount: card.successCount ?? 0,
      reviewInterval: card.reviewInterval ?? 0,
      nextReviewDate: card.nextReviewDate ?? today(),
      createdAt,
      updatedAt,
    });
    for (const v of card.fieldValues) {
      valueRows.push({
        cardId: id,
        fieldName: v.fieldName,
        content: v.content,
        createdAt,
        updatedAt,
      });
    }
    for (const log of card.cardLogs) {
      const logAt = dt(log.createdAt);
      logRows.push({
        cardId: id,
        answerTime: log.answerTime,
        nextReviewInterval: log.nextReviewInterval,
        createdAt: logAt,
      });
    }
  }

  const deckCreatedAt = dt(input.deckInfo.createdAt);
  const fieldsJson = JSON.stringify(input.deckInfo.cardFields);

  const deckInsert = db
    .insert(decks)
    .values({
      id: deckId,
      userId,
      deckName: input.deckInfo.deckName,
      deckDescription: input.deckInfo.deckDescription,
      createdAt: deckCreatedAt,
      updatedAt: dt(input.deckInfo.updatedAt, deckCreatedAt),
    })
    .toSQL();

  // json_each を使う生 SQL は Drizzle の batch に載らないため D1 の batch を直接使う
  const d1 = db.$client;
  const stmt = (query: string, ...params: unknown[]) =>
    d1.prepare(query).bind(...params);

  await d1.batch([
    stmt(deckInsert.sql, ...deckInsert.params),
    stmt(
      `INSERT INTO card_fields (deck_id, field_name, field_type, created_at, updated_at)
       SELECT ?1, j.value ->> '$.fieldName', j.value ->> '$.fieldType', ?2, ?2
       FROM json_each(?3) AS j`,
      deckId,
      deckCreatedAt,
      fieldsJson,
    ),
    ...chunkByJsonSize(cardRows).map((json) =>
      stmt(
        `INSERT INTO cards (id, deck_id, success_count, review_interval, next_review_date, created_at, updated_at)
         SELECT j.value ->> '$.id', ?1, j.value ->> '$.successCount', j.value ->> '$.reviewInterval',
                j.value ->> '$.nextReviewDate', j.value ->> '$.createdAt', j.value ->> '$.updatedAt'
         FROM json_each(?2) AS j`,
        deckId,
        json,
      ),
    ),
    ...chunkByJsonSize(valueRows).map((json) =>
      stmt(
        `INSERT INTO card_values (card_id, card_field_id, content, created_at, updated_at)
         SELECT j.value ->> '$.cardId', f.id, j.value ->> '$.content', j.value ->> '$.createdAt', j.value ->> '$.updatedAt'
         FROM json_each(?2) AS j
         JOIN card_fields AS f ON f.deck_id = ?1 AND f.field_name = j.value ->> '$.fieldName'`,
        deckId,
        json,
      ),
    ),
    ...chunkByJsonSize(logRows).map((json) =>
      stmt(
        `INSERT INTO card_logs (card_id, answer_time, next_review_interval, created_at, updated_at)
         SELECT j.value ->> '$.cardId', j.value ->> '$.answerTime', j.value ->> '$.nextReviewInterval',
                j.value ->> '$.createdAt', j.value ->> '$.createdAt'
         FROM json_each(?1) AS j`,
        json,
      ),
    ),
  ]);

  return deckId;
}
