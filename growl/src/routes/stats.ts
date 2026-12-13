import { Hono } from "hono";
import type { AppEnv } from "../env";
import { zValidator } from "../lib/validator";
import { studiedDaysQuerySchema } from "../schemas/stats";
import {
  getCardSuccessDistribution,
  getLearningHistory,
  getStudiedDays,
} from "../services/stats";

export const stats = new Hono<AppEnv>()
  .get("/learning-history", async (c) => {
    return c.json(await getLearningHistory(c.var.db, c.var.user.id));
  })
  .get("/card-distribution", async (c) => {
    return c.json(await getCardSuccessDistribution(c.var.db, c.var.user.id));
  })
  .get(
    "/studied-days",
    zValidator("query", studiedDaysQuerySchema),
    async (c) => {
      const { year, month } = c.req.valid("query");
      return c.json(await getStudiedDays(c.var.db, c.var.user.id, year, month));
    },
  );
