import { relations } from "drizzle-orm";
import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { nowDateTime } from "../lib/date";

// 日時は JST のローカル時刻文字列 "YYYY-MM-DD HH:MM:SS" で保持する（旧 MySQL DATETIME と同じ値）
const timestamps = {
  createdAt: text("created_at").notNull().$defaultFn(nowDateTime),
  updatedAt: text("updated_at")
    .notNull()
    .$defaultFn(nowDateTime)
    .$onUpdateFn(nowDateTime),
};

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  userName: text("user_name").notNull(),
  email: text("email").notNull().unique(),
  avatarUrl: text("avatar_url"),
  ...timestamps,
});

export const decks = sqliteTable(
  "decks",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    deckName: text("deck_name").notNull(),
    deckDescription: text("deck_description").notNull(),
    ...timestamps,
  },
  (t) => [index("decks_user_id_created_at_idx").on(t.userId, t.createdAt)],
);

export const cardFields = sqliteTable(
  "card_fields",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    deckId: text("deck_id")
      .notNull()
      .references(() => decks.id, { onDelete: "cascade" }),
    fieldName: text("field_name").notNull(),
    fieldType: text("field_type").notNull(),
    ...timestamps,
  },
  (t) => [index("card_fields_deck_id_idx").on(t.deckId)],
);

export const cards = sqliteTable(
  "cards",
  {
    id: text("id").primaryKey(),
    deckId: text("deck_id")
      .notNull()
      .references(() => decks.id, { onDelete: "cascade" }),
    successCount: integer("success_count").notNull(),
    reviewInterval: integer("review_interval").notNull(),
    // JST の日付 "YYYY-MM-DD"
    nextReviewDate: text("next_review_date").notNull(),
    ...timestamps,
  },
  (t) => [
    index("cards_deck_id_next_review_date_idx").on(t.deckId, t.nextReviewDate),
    index("cards_deck_id_created_at_idx").on(t.deckId, t.createdAt),
  ],
);

export const cardValues = sqliteTable(
  "card_values",
  {
    cardId: text("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    cardFieldId: integer("card_field_id")
      .notNull()
      .references(() => cardFields.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    ...timestamps,
  },
  (t) => [
    primaryKey({ columns: [t.cardId, t.cardFieldId] }),
    index("card_values_card_field_id_idx").on(t.cardFieldId),
  ],
);

export const cardLogs = sqliteTable(
  "card_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    cardId: text("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    answerTime: real("answer_time").notNull(),
    nextReviewInterval: integer("next_review_interval").notNull(),
    ...timestamps,
  },
  (t) => [index("card_logs_card_id_created_at_idx").on(t.cardId, t.createdAt)],
);

export const usersRelations = relations(users, ({ many }) => ({
  decks: many(decks),
}));

export const decksRelations = relations(decks, ({ one, many }) => ({
  user: one(users, { fields: [decks.userId], references: [users.id] }),
  cardFields: many(cardFields),
  cards: many(cards),
}));

export const cardFieldsRelations = relations(cardFields, ({ one, many }) => ({
  deck: one(decks, { fields: [cardFields.deckId], references: [decks.id] }),
  cardValues: many(cardValues),
}));

export const cardsRelations = relations(cards, ({ one, many }) => ({
  deck: one(decks, { fields: [cards.deckId], references: [decks.id] }),
  cardValues: many(cardValues),
  cardLogs: many(cardLogs),
}));

export const cardValuesRelations = relations(cardValues, ({ one }) => ({
  card: one(cards, { fields: [cardValues.cardId], references: [cards.id] }),
  cardField: one(cardFields, {
    fields: [cardValues.cardFieldId],
    references: [cardFields.id],
  }),
}));

export const cardLogsRelations = relations(cardLogs, ({ one }) => ({
  card: one(cards, { fields: [cardLogs.cardId], references: [cards.id] }),
}));

export type Deck = typeof decks.$inferSelect;
export type Card = typeof cards.$inferSelect;
export type CardField = typeof cardFields.$inferSelect;
