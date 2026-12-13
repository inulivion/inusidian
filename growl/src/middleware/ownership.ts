import { and, eq } from "drizzle-orm";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import { cards, decks, type Card, type Deck } from "../db/schema";
import type { AppEnv } from "../env";

type DeckEnv = AppEnv & { Variables: { deck: Deck } };
type CardEnv = DeckEnv & { Variables: { card: Card } };

/** パスの :deckId がログインユーザーのデッキであることを確認する。他人のデッキは存在しない扱い（404） */
export const deckOwner = createMiddleware<DeckEnv>(async (c, next) => {
  const deckId = c.req.param("deckId");
  const deck = deckId
    ? await c.var.db
        .select()
        .from(decks)
        .where(and(eq(decks.id, deckId), eq(decks.userId, c.var.user.id)))
        .get()
    : undefined;
  if (!deck) throw new HTTPException(404, { message: "Deck not found" });
  c.set("deck", deck);
  await next();
});

/** パスの :cardId が確認済みデッキ（deckOwner）に属することを確認する */
export const cardOwner = createMiddleware<CardEnv>(async (c, next) => {
  const cardId = c.req.param("cardId");
  const card = cardId
    ? await c.var.db
        .select()
        .from(cards)
        .where(and(eq(cards.id, cardId), eq(cards.deckId, c.var.deck.id)))
        .get()
    : undefined;
  if (!card) throw new HTTPException(404, { message: "Card not found" });
  c.set("card", card);
  await next();
});
