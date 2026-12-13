import { HTTPException } from "hono/http-exception";
import { jwk } from "hono/jwk";
import { factory } from "../factory";
import { findOrCreateUserByEmail } from "../services/user";

/** Auth0 の Action で access token に付与しているメールアドレスのカスタムクレーム */
const EMAIL_CLAIM = "http://claim/email";

const JWKS_TTL_MS = 10 * 60 * 1000;
let jwksCache:
  { issuer: string; keys: JsonWebKey[]; expiresAt: number } | undefined;

/** Auth0 の JWKS を isolate 内でキャッシュして返す（リクエスト毎の外部 fetch を避ける） */
async function getJwks(issuer: string): Promise<JsonWebKey[]> {
  if (
    jwksCache &&
    jwksCache.issuer === issuer &&
    jwksCache.expiresAt > Date.now()
  ) {
    return jwksCache.keys;
  }
  const res = await fetch(new URL(".well-known/jwks.json", issuer));
  if (!res.ok) {
    throw new HTTPException(503, { message: "Failed to fetch JWKS" });
  }
  const { keys } = await res.json<{ keys: JsonWebKey[] }>();
  jwksCache = { issuer, keys, expiresAt: Date.now() + JWKS_TTL_MS };
  return keys;
}

/** Bearer トークン（Auth0 の access token）を検証する */
export const verifyToken = factory.createMiddleware((c, next) =>
  jwk({
    alg: ["RS256"],
    keys: () => getJwks(c.env.AUTH0_ISSUER),
    verification: {
      iss: c.env.AUTH0_ISSUER,
      aud: c.env.AUTH0_AUDIENCE,
      typ: ["JWT", "at+jwt"],
    },
  })(c, next),
);

/** トークンのメールアドレスからユーザーを解決する。初回アクセス時はユーザーを作成する */
export const currentUser = factory.createMiddleware(async (c, next) => {
  const payload = c.get("jwtPayload") as Record<string, unknown> | undefined;
  const email = payload?.[EMAIL_CLAIM];
  if (typeof email !== "string" || email.length === 0) {
    throw new HTTPException(401, { message: "Token is missing email claim" });
  }
  c.set("user", await findOrCreateUserByEmail(c.var.db, email));
  await next();
});
