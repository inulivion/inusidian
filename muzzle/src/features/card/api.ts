import "server-only";

import { api, query } from "@/lib/api";

export async function getCard(deckId: string, cardId: string) {
  return query(
    api.decks[":deckId"].cards[":cardId"].$get({ param: { deckId, cardId } }),
  );
}
