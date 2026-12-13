import "server-only";

import { api, query } from "@/lib/api";

export async function getDecks() {
  return query(api.decks.$get());
}

export async function getDeck(deckId: string) {
  return query(api.decks[":deckId"].$get({ param: { deckId } }));
}
