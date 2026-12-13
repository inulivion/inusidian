import type { InferRequestType, InferResponseType } from "hono/client";
import type { api } from "@/lib/api";

type Cards = (typeof api.decks)[":deckId"]["cards"];

/** カード（一覧・復習で使う形） */
export type Card = InferResponseType<Cards["$get"], 200>[number];

/** カードの詳細（前後のカード ID を含む） */
export type CardDetail = InferResponseType<Cards[":cardId"]["$get"], 200>;

export type CardValuesInput = InferRequestType<
  Cards["$post"]
>["json"]["values"];
