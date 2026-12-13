import { Hono } from "hono";
import type { AppEnv } from "../env";
import { zValidator } from "../lib/validator";
import { cardOwner, deckOwner } from "../middleware/ownership";
import {
  createCardSchema,
  listCardsQuerySchema,
  reviewSchema,
  updateCardSchema,
} from "../schemas/card";
import {
  createCard,
  deleteCard,
  getCardDetail,
  listCards,
  updateCard,
} from "../services/card";
import { recordReview } from "../services/review";

/** /decks/:deckId/cards 配下。すべてのルートでデッキの所有者を確認する */
export const cards = new Hono<AppEnv>()
  .use(deckOwner)
  .get("/", zValidator("query", listCardsQuerySchema), async (c) => {
    const { due } = c.req.valid("query");
    return c.json(
      await listCards(c.var.db, c.var.deck.id, { dueOnly: due === "true" }),
    );
  })
  .post("/", zValidator("json", createCardSchema), async (c) => {
    const card = await createCard(
      c.var.db,
      c.var.deck,
      c.req.valid("json").values,
    );
    return c.json(card, 201);
  })
  .get("/:cardId", cardOwner, async (c) => {
    return c.json(await getCardDetail(c.var.db, c.var.card));
  })
  .patch(
    "/:cardId",
    cardOwner,
    zValidator("json", updateCardSchema),
    async (c) => {
      return c.json(
        await updateCard(c.var.db, c.var.card, c.req.valid("json").values),
      );
    },
  )
  .delete("/:cardId", cardOwner, async (c) => {
    await deleteCard(c.var.db, c.var.card);
    return c.body(null, 204);
  })
  .post(
    "/:cardId/reviews",
    cardOwner,
    zValidator("json", reviewSchema),
    async (c) => {
      return c.json(
        await recordReview(c.var.db, c.var.card, c.req.valid("json")),
        201,
      );
    },
  );
