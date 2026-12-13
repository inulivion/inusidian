import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "./env";
import { currentUser, verifyToken } from "./middleware/auth";
import { dbMiddleware } from "./middleware/db";
import { cards } from "./routes/cards";
import { decks } from "./routes/decks";
import { me } from "./routes/me";
import { stats } from "./routes/stats";

const app = new Hono<AppEnv>().basePath("/api");

app.use(verifyToken, dbMiddleware, currentUser);

const routes = app
  .route("/me", me)
  .route("/decks", decks)
  .route("/decks/:deckId/cards", cards)
  .route("/stats", stats);

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    if (err.status >= 500)
      console.error(`[${err.status}] ${c.req.method} ${c.req.path}`, err);
    return c.json({ message: err.message }, err.status);
  }
  console.error(`[500] ${c.req.method} ${c.req.path}`, err);
  return c.json({ message: "Internal Server Error" }, 500);
});

app.notFound((c) => c.json({ message: "Not Found" }, 404));

export type AppType = typeof routes;
export default app;
