import { Hono } from "hono";
import type { AppEnv } from "../env";
import { zValidator } from "../lib/validator";
import { deckOwner } from "../middleware/ownership";
import { createDeckSchema, updateDeckSchema } from "../schemas/deck";
import { deckIoSchema } from "../schemas/deck-io";
import {
  createDeck,
  deleteDeck,
  getDeckDetail,
  listDecks,
  updateDeck,
} from "../services/deck";
import { exportDeck, importDeck } from "../services/deck-io";

export const decks = new Hono<AppEnv>()
  .get("/", async (c) => {
    return c.json(await listDecks(c.var.db, c.var.user.id));
  })
  .post("/", zValidator("json", createDeckSchema), async (c) => {
    const deck = await createDeck(c.var.db, c.var.user.id, c.req.valid("json"));
    return c.json(deck, 201);
  })
  .post("/import", zValidator("json", deckIoSchema), async (c) => {
    const deckId = await importDeck(
      c.var.db,
      c.var.user.id,
      c.req.valid("json"),
    );
    return c.json({ id: deckId }, 201);
  })
  .get("/:deckId", deckOwner, async (c) => {
    return c.json(await getDeckDetail(c.var.db, c.var.deck));
  })
  .patch(
    "/:deckId",
    deckOwner,
    zValidator("json", updateDeckSchema),
    async (c) => {
      return c.json(
        await updateDeck(c.var.db, c.var.deck, c.req.valid("json")),
      );
    },
  )
  .delete("/:deckId", deckOwner, async (c) => {
    await deleteDeck(c.var.db, c.var.deck);
    return c.body(null, 204);
  })
  .get("/:deckId/export", deckOwner, async (c) => {
    return c.json(await exportDeck(c.var.db, c.var.deck));
  });
