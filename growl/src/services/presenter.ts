import type { Card, CardField } from "../db/schema";
import { toApiDateTime } from "../lib/date";

/** API 応答の整形（日時は "YYYY-MM-DDTHH:MM:SS"） */
export function presentCardField(field: CardField) {
  return {
    id: field.id,
    fieldName: field.fieldName,
    fieldType: field.fieldType,
    createdAt: toApiDateTime(field.createdAt),
    updatedAt: toApiDateTime(field.updatedAt),
  };
}

export type CardWithValues = Card & {
  cardValues: { content: string; cardField: CardField }[];
};

export function presentCard(card: CardWithValues) {
  return {
    id: card.id,
    deckId: card.deckId,
    successCount: card.successCount,
    reviewInterval: card.reviewInterval,
    nextReviewDate: card.nextReviewDate,
    createdAt: toApiDateTime(card.createdAt),
    updatedAt: toApiDateTime(card.updatedAt),
    cardValues: card.cardValues.map((v) => ({
      content: v.content,
      field: presentCardField(v.cardField),
    })),
  };
}
