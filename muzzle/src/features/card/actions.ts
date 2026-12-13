"use server";

import { api, toResult } from "@/lib/api";
import type { CardValuesInput } from "./types";

export async function createCard(deckId: string, values: CardValuesInput) {
  return toResult(
    api.decks[":deckId"].cards.$post({ param: { deckId }, json: { values } }),
  );
}

export async function updateCard(
  deckId: string,
  cardId: string,
  values: CardValuesInput,
) {
  return toResult(
    api.decks[":deckId"].cards[":cardId"].$patch({
      param: { deckId, cardId },
      json: { values },
    }),
  );
}

export async function deleteCard(deckId: string, cardId: string) {
  return toResult(
    api.decks[":deckId"].cards[":cardId"].$delete({
      param: { deckId, cardId },
    }),
  );
}
