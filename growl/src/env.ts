import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "./db/schema";

export type Database = DrizzleD1Database<typeof schema> & {
  $client: D1Database;
};

export type Bindings = {
  DB: D1Database;
  AUTH0_ISSUER: string;
  AUTH0_AUDIENCE: string;
};

export type CurrentUser = {
  id: string;
  email: string;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: {
    db: Database;
    user: CurrentUser;
  };
};
