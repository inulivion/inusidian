import type { InferRequestType, InferResponseType } from "hono/client";
import type { api } from "@/lib/api";

type Decks = typeof api.decks;
type DeckById = Decks[":deckId"];

/** デッキ一覧の1件（cardCount / dueCardCount を含む） */
export type DeckSummary = InferResponseType<Decks["$get"], 200>[number];

/** デッキの詳細（フィールドとカードを含む） */
export type DeckDetail = InferResponseType<DeckById["$get"], 200>;

export type CreateDeckInput = InferRequestType<Decks["$post"]>["json"];
export type UpdateDeckInput = InferRequestType<DeckById["$patch"]>["json"];

/** エクスポート / インポートの JSON */
export type DeckIo = InferRequestType<Decks["import"]["$post"]>["json"];
