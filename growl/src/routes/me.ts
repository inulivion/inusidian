import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../env";
import { getProfile } from "../services/user";

export const me = new Hono<AppEnv>().get("/", async (c) => {
  const profile = await getProfile(c.var.db, c.var.user.id);
  if (!profile) throw new HTTPException(404, { message: "User not found" });
  return c.json(profile);
});
