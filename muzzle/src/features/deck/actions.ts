"use server";

import { api, toResult } from "@/lib/api";
import type { CreateDeckInput, DeckIo, UpdateDeckInput } from "./types";

export async function createDeck(json: CreateDeckInput) {
  return toResult(api.decks.$post({ json }));
}

export async function updateDeck(deckId: string, json: UpdateDeckInput) {
  return toResult(api.decks[":deckId"].$patch({ param: { deckId }, json }));
}

export async function deleteDeck(deckId: string) {
  return toResult(api.decks[":deckId"].$delete({ param: { deckId } }));
}

export async function exportDeck(deckId: string) {
  return toResult(api.decks[":deckId"].export.$get({ param: { deckId } }));
}

export async function importDeck(json: DeckIo) {
  return toResult(api.decks.import.$post({ json }));
}
