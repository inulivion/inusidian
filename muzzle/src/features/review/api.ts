import "server-only";

import { api, query } from "@/lib/api";

/** 今日復習するカード */
export async function getDueCards(deckId: string) {
  return query(
    api.decks[":deckId"].cards.$get({
      param: { deckId },
      query: { due: "true" },
    }),
  );
}
