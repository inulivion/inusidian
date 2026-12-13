"use server";

import { api, toResult } from "@/lib/api";

export async function recordReview(
  deckId: string,
  cardId: string,
  result: "success" | "failure",
  answerTime: number,
) {
  return toResult(
    api.decks[":deckId"].cards[":cardId"].reviews.$post({
      param: { deckId, cardId },
      json: { result, answerTime },
    }),
  );
}
